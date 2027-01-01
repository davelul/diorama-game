/**
 * What a Warden can do: the forty abilities, one drawing each (id = ability id), the small sign of each form, the marks of the elements,
 * what a tower may be told to aim at, and the kinds of weapon.
 */
import type { AbilityId, AbilitySlot, ElementId, HeroId } from '@/sim/types';
import { HEROES } from '@/content/heroes';
import type { UiIcon } from '../icons';
import { rows } from './rows';
import { p, k, s, c, b, o, f } from './pen';

const star4 = (x: number, y: number, r: number, w = 0.3): string => { const q = r * w; return `M${x} ${y - r}l${q} ${r - q} ${r - q} ${q}-${r - q} ${q}-${q} ${r - q}-${q}-${r - q}-${r - q}-${q} ${r - q}-${q}Z`; };
const hood = (x: number, y: number, z = 1): string => { const n = (v: number): string => (v * z).toFixed(1); return `M${x} ${y}c${n(-7)} ${n(3)} ${n(-10)} ${n(8)} ${n(-10)} ${n(15)} 0 ${n(5)} ${n(-3)} ${n(9)} ${n(-4)} ${n(13)}h${n(28)}c${n(-1)} ${n(-4)} ${n(-4)} ${n(-8)} ${n(-4)} ${n(-13)} 0 ${n(-7)} ${n(-3)} ${n(-12)} ${n(-10)} ${n(-15)}Z`; };
const inHood = (x: number, y: number, z = 1): string => { const n = (v: number): string => (v * z).toFixed(1); return `M${x} ${(y + 7 * z).toFixed(1)}c${n(-4)} ${n(2)} ${n(-6)} ${n(5)} ${n(-6)} ${n(8)} 0 ${n(4)} ${n(3)} ${n(6)} ${n(6)} ${n(6)}s${n(6)} ${n(-2)} ${n(6)} ${n(-6)}c0 ${n(-3)} ${n(-2)} ${n(-6)} ${n(-6)} ${n(-8)}Z`; };

/** in the order of the Wardens, four each */
const drawn = {
  dash: p('M28 10l12 14-12 14') + p('M16 13l9 11-9 11') + k('M5 17h9M3 24h13M5 31h9'),
  rootarrow: p('M24 3v24M17 4l7 7 7-7M17 11l7 7 7-7') + s('M15 24h18L24 36Z') + p('M24 35c0 5-5 4-10 5-4 1-7 2-9 5M24 35c0 5 5 4 10 5 4 1 7 2 9 5M24 35v10M14 40c-3-2-6-3-10-2M34 40c3-2 6-3 10-2') + b('M32 23c2-6 7-8 13-7 0 6-5 10-13 7Z'),
  arrowrain: p('M12 5v22M24 9v27M36 5v22') + s('M8.500 25h7L12 33ZM20.500 34h7L24 43ZM32.500 25h7L36 33Z') + k('M9 8l3 3 3-3M21 12l3 3 3-3M33 8l3 3 3-3M4 39h11M33 39h11'),
  huntmark: b('M27 4A20.500 20.500 0 1 0 44 31 17 17 0 0 1 27 4Z') + b(star4(35, 15, 10)),
  hunt: b('M24 43c-4-3-7-9-7-15l3-5h8l3 5c0 6-3 12-7 15Z') + p('M20 23c-6-1-10-4-11-9M9 14c-3-1-4-4-4-7M10.500 17c-3 1-5.500 0-7-2M15 20.500c-1-4 0-7 2-10') + p('M28 23c6-1 10-4 11-9M39 14c3-1 4-4 4-7M37.500 17c3 1 5.500 0 7-2M33 20.500c1-4 0-7-2-10') + c(21, 30, 1.3, 's') + c(27, 30, 1.3, 's'),
  goldseam: p('M3 36 13 25l4 6 9-13 4 6 8-10') + s('M34 9 46 4 41 17Z') + k('M4 24h9M9 16h13M22 40h13M18 34h9') + s('M25 33l1.500 3.500L30 38l-3.500 1.500L25 43l-1.500-3.500L20 38l3.500-1.500Z'),
  risingcut: b('M5 44C6 25 17 11 37 9L34 3l12 6-8 11-1-6C25 17 18 28 19 44Z') + o(12, 12, 8) + c(9.5, 12, 1.5, 's') + c(15, 12, 1.5, 's') + k('M32 30c-3 3-5 8-5 13M41 27c-4 4-6 10-6 16'),
  answer: p('M8 33A18 18 0 1 1 40 33') + s('M46 25 40 38 30 29Z') + b('M24 9l5 7v18H19V16Z') + k('M24 15v15') + p('M14 34h20M24 34v9M20 44h8'),
  shards: b('M24 3l5 13-9 3Z') + b('M44 14l-9 11-5-8Z') + b('M44 36l-14-2 4-9Z') + b('M25 46l-5-13 9-2Z') + b('M4 35l9-11 5 8Z') + b('M4 13l14 2-4 9Z') + c(24, 24.5, 3.6, 's') + k('M10 6C6 9 4 11 3 15M38 43c4-3 6-5 7-9'),
  inkline: b('M3 40c7-7 13-1 21-3s13-5 21-2l-1 6c-7-2-12 1-19 3s-14-3-21 2Z') + b('M38 2l7 6-15 17-7-6Z') + b('M23 19l7 6c-3 5-9 8-16 7 3-3 3-9 9-13Z'),
  fullstop: s('M24 14c7 0 10 4.500 10 10s-4 10-10 10-10-4.500-10-10 3-10 10-10Z') + p('M24 3c13 0 21 9 21 21M24 45C11 45 3 36 3 24') + p('M40.500 20l4.500 4 2.500-5.500M7.500 28 3 24.500.8 29.500') + c(35, 38, 2, 's') + c(12.5, 10, 2, 's'),
  strikeout: p('M8 21V6l8 15V6M23 6v15M23 6h7M23 13h6M23 21h7M36 21V6h3.500a4 4 0 0 1 0 8H36l7 7') + s('M3 16.500 45 9v5L3 21.500Z') + b('M17 26 3 36l14 10v-6h28v-8H17Z'),
  chapter: b('M5 5h18v16H5Z') + b('M25 15h18v17H25Z') + b('M6 26h16v16H6Z') + p('M10 17l4-8 4 8M30 19v9M38 19l-7 4.500 7 4.500M14 30v8M10 32l8 4M18 32l-8 4') + k('M31 4v7M38 3v8M29 36v7M37 36v5'),
  punchbolt: p('M5 24h27') + s('M30 15.500 45 24 30 32.500 33 24Z') + p('M5 24l5-5M5 24l5 5M11 24l5-5M11 24l5 5') + k('M22 11c4 3 6 7 6 13s-2 10-6 13'),
  anchorbolt: b('M21 19h6v17c5-1 8-4 9-8l-4 1 7-10 7 10-4-1c-1 10-8 16-18 16S7 38 6 28l-4 1 7-10 7 10-4-1c1 4 4 7 9 8Z') + b('M13 19h22v5H13Z') + p('M24 19v-4') + p('M24 15a5.500 5.500 0 1 1 .1 0Z'),
  onmymark: p('M25 25C18 30 14 37 13 46') + b('M30 2l4 9 10 1-7.500 6.500L39 28l-9-5-9 5 2.500-9.500L16 12l10-1Z') + p('M10 6l4 3M8 20h5M45 32l-4-3M30 34v5'),
  holdline: b('M13 15C10 10 6 7 1 6c0 4 1 6 3 8-1 0-2 0-3 1 1 4 3 6 5 7-1 1-2 1-3 2 3 4 7 5 11 5Z') + b('M35 15c3-5 7-8 12-9 0 4-1 6-3 8 1 0 2 0 3 1-1 4-3 6-5 7 1 1 2 1 3 2-3 4-7 5-11 5Z') + b('M24 7l12 5v13c0 9-5 15-12 20-7-5-12-11-12-20V12Z') + s(star4(24, 24, 9)),
  flareup: b('M24 2c5 7 9 9 9 16a9 9 0 0 1-18 0c0-4 2-6 4-8 0 3 1 4 2 4 1-4 0-8 3-12Z') + b('M11 24c4 5 7 7 7 13a7 7 0 0 1-14 0c0-5 4-7 7-13Z') + b('M37 24c4 5 7 7 7 13a7 7 0 0 1-14 0c0-5 4-7 7-13Z') + s('M24 15c2 2 3 3 3 5a3 3 0 0 1-6 0c0-2 1-3 3-5Z') + k('M24 31v6M24 41v3'),
  strike: p('M6 42 26 22') + b('M26 22c-3-6 1-11 5-17 0 5 3 6 6 9 4 5 2 12-3 14-4 1.500-7-1-8-6Z') + k('M4 30l9-9M3 22l7-7M14 42l8-8') + s('M31 24c-1.500-3 .500-5 2-7 1.500 2 3 4 2 6.500-.800 1.800-3 2-4 .500Z'),
  wisp: b('M25 2c3 8 15 12 15 26a15.500 15.500 0 0 1-31 0c0-6 3-9 5-13 1 4 2 6 4 6 3-6 2-13 7-19Z') + c(18.5, 29, 2.7, 's') + c(30, 29, 2.7, 's') + p('M21 36c2 2 5 2 7 0'),
  bonfire: b('M24 5c7 8 10 11.500 10 17.500A10 10 0 0 1 24 33a10 10 0 0 1-10-10.500C14 16.500 17 13 24 5Z') + s('M24 18c3 3.500 4 5.500 4 8a4 4 0 0 1-8 0c0-2.500 1-4.500 4-8Z') + p('M8 42l32-9M8 33l32 9') + k('M5 24c0 4 1 6 3 8M43 24c0 4-1 6-3 8'),
  haulin: p('M26 6C19 1 9 3 5 11') + b('M27 13h6v17c0 19-25 19-25 3v-3l-5 2 6-14 10 12-5-1v4c0 8 13 7 13-3Z') + o(30, 8, 5),
  stitch: p('M39 9 21 27') + b('M21 27l-4.500 1.500L18 24 37 6.500a2.600 2.600 0 0 1 4 3.700Z') + p('M39 9c-12-4-26-2-29 6s8 8 8 13-9 4-11 9 6 7 12 4') + k('M25 38h5M33 38h5M41 38h3'),
  lifeline: b('M3 15h4v3h3v-3h4v3h-1v27H4V18H3Z') + b('M34 15h4v3h3v-3h4v3h-1v27h-9V18h-1Z') + b('M24 24c-4-6-10-5-10-1s6 4 10 1c4 3 10 3 10-1s-6-5-10 1Z') + p('M22 26l-4 10M26 26l4 10') + k('M24 5v7M16 7l2 5M32 7l-2 5'),
  patchwork: b('M2 45c4-9 12-13 22-13s18 4 22 13Z') + b(star4(24, 18, 16)) + p('M6 12l4 3M42 12l-4 3M5 25h5M38 25h5'),
  calledhome: b('M21 4l20 11-6 11-20-11Z') + b('M22 20l6 3.300L17 43l-6-3.300Z') + p('M45 27c0 9-6 15-14 16') + s('M33 36v12l-10-5Z'),
  temper: b('M12 30h6v4h3v-4h6v4h3v-4h6v15H12Z') + b('M19 3l20 6-3 10-20-6Z') + b('M26 15l5 1.500L28 27l-5-1.500Z') + p('M6 24l5 2M5 15l5 3M42 25l-5 2'),
  rod: b('M33 2 18 25h9l-7 20 24-27H32l10-16Z') + p('M10 15v29M4 45h13') + o(10, 11, 4.5),
  greathammer: b('M21 14h6v16h-6Z') + b('M11 19a7.500 7.500 0 0 1 1-14.500A11 11 0 0 1 32 3a8 8 0 0 1 5 16Z') + b('M7 28h34v12H7Z') + k('M13 28v12M35 28v12') + p('M3 45h9M17 45h14M36 45h9'),
  fetch: o(24, 34, 10) + b('M13 14C5 20 2 31 9 43c0-9 3-14 9-19l3-9Z') + b('M35 14c8 6 11 17 4 29 0-9-3-14-9-19l-3-9Z') + b('M20 14h8c1 9 0 16-4 22-4-6-5-13-4-22Z') + b('M15 2h18l4 14H11Z'),
  breath: b('M3 24C16 20 23 6 45 4c-4 4-5 7-2 11-6 1-6 5 1 9-7 4-7 8-1 9-3 4-2 7 2 11C23 42 16 28 3 24Z') + s('M12 24c8-2 13-9 23-10-3 3-2 6 2 10-4 4-5 7-2 10-10-1-15-8-23-10Z'),
  swallow: b('M2 17C6 6 19 1 31 6l14 4-2 8-15 2c-5 1-7 3-8 6l-8 7C6 30 3 24 2 17Z') + b('M12 33l9-6c4 4 9 5 15 4l7-1c-2 10-11 15-20 14-6-1-10-5-11-11Z') + b('M9 9 3 1l14 3Z') + f('M31 19l3 7 4-8Z') + p('M31 19l3 7 4-8') + f('M30 31l3-7 4 7Z') + p('M30 31l3-7 4 7') + o(43, 24.5, 4) + c(21, 13, 2.3, 's'),
  ride: b('M23 31C20 15 12 7 2 6c1 5 3 7 5 9-2 0-3 0-4 1 2 4 4 6 7 7-2 1-3 1-4 3 4 5 10 7 17 5Z') + b('M25 31C28 15 36 7 46 6c-1 5-3 7-5 9 2 0 3 0 4 1-2 4-4 6-7 7 2 1 3 1 4 3-4 5-10 7-17 5Z') + p('M24 45V34M18 39l6-6 6 6'),
  leap: p('M4 44C4 24 11 10 22 7') + k('M11 44c0-13 4-22 11-26') + b('M21 2l4-2 12 22-5 3Z') + b('M27 27l14-8 4 25Z') + p('M25 46h9'),
  seize: b('M4 4h40v8l-4 9-5-8-5 10-6-10-6 10-5-10-5 8-4-9Z') + b('M4 44h40v-8l-4-9-5 8-5-9-6 9-6-9-5 9-5-8-4 9Z'),
  howl: b('M5 46c-1-12 2-21 9-27L9 8l11 5L36 2l4 3-9 9 12 0-1 5-14 6c0 8 3 14 8 21Z') + c(25, 15, 1.9, 's') + k('M13 34c2 2 2 5 1 8M20 32c2 3 2 7 1 10') + p('M45 3c2 3 2 6 1 9'),
  fimbul: p('M24 2v28M12 9l24 14M36 9 12 23M20 4l4 4 4-4M20 28l4-4 4 4M11 14l5-2-1-5M37 18l-5 2 1 5M37 14l-5-2 1-5M11 18l5 2-1 5') + b('M2 46c5-11 13-13 20-8 6-7 17-7 24 8Z'),
  shadowstep: b(hood(33, 4, 1)) + s(inHood(33, 4, 1)) + p('M14 9C8 12 5 17 5 23c0 5-3 8-4 12h13') + k('M3 41h15M7 46h13M18 24h-7M18 18h-4'),
  tradeplaces: b('M4 9h24V2l16 11.500L28 25v-7H4Z') + b('M44 30H20v-7L4 34.500 20 46v-7h24Z'),
  blackout: o(24, 17, 15) + b('M29 5a13 13 0 1 0 5 20A11 11 0 0 1 29 5Z') + b('M3 31h42v14H3Z') + k('M3 38h42M13 31v7M27 31v7M39 31v7M9 38v7M21 38v7M34 38v7'),
  fourofhim: b(hood(10, 5, 0.66)) + b(hood(38, 5, 0.66)) + b(hood(24, 2, 0.66)) + b(hood(24, 15, 1.06)) + s(inHood(24, 15, 1.06)) + s(inHood(10, 5, 0.66)) + s(inHood(38, 5, 0.66)),
} as const;
const other = {
  steady: c(24, 24, 15) + c(24, 24, 7) + c(24, 24, 1.8, 's') + p('M24 4v9M24 35v9M4 24h9M35 24h9'),
  bow: p('M14 5c18 6 18 32 0 38') + p('M14 5 9 24l5 19') + p('M9 24h30') + s('M36 19.500 45 24l-9 4.500 2-4.500Z') + p('M9 24l-4-3M9 24l-4 3'),
  blade: b('M43 5 41 16 20 34l-6-6L32 7Z') + k('M37 11 18 30') + b('M9 25c5 2 12 9 14 14l-4 3C17 36 12 31 6 29Z') + b('M12 33l4 4-7 8-6-6Z'),
  quill: b('M44 4C27 4 16 13 14 28l-1 8 7-2C34 31 43 20 44 4Z') + p('M44 4 7 42') + k('M27 14l3 6M21 20l4 6M36 9l1 5') + s('M8 36c3.500 4 4 6 1.500 8.500-2.500 1.500-6 0-6-3 0-2 2-3 4.500-5.500Z'),
  autohit: p('M7 20A18 18 0 0 1 40 15M41 28A18 18 0 0 1 8 33') + s('M45 9v11H34ZM3 39V28h11Z') + b('M24 11l4.500 6v12h-9V17Z') + p('M17 30h14M24 30v6'),
  again: p('M10 31A16 16 0 1 0 12 14') + s('M4 8l14 1-9 11Z'),
  el_fire: b('M25 3c3 8 14 11 14 25a15 15 0 0 1-30 0c0-6 3-9 5-13 1 4 2 6 4 6 3-6 2-12 7-18Z') + s('M24 24c4 4 6 6 6 10a6 6 0 0 1-12 0c0-4 3-6 6-10Z'),
  el_frost: b('M20.8 14.0L15.8 10.5L18.6 6.0L20.8 7.2L20.8 1.5L27.2 1.5L27.2 7.2L29.4 6.0L32.2 10.5L27.2 14.0L31.1 16.2L31.6 10.1L36.9 10.3L36.9 12.8L41.9 10.0L45.1 15.5L40.1 18.4L42.3 19.7L39.8 24.4L34.3 21.8L34.3 26.2L39.8 23.6L42.3 28.3L40.1 29.6L45.1 32.5L41.9 38.0L36.9 35.2L36.9 37.7L31.6 37.9L31.1 31.8L27.2 34.0L32.2 37.5L29.4 42.0L27.2 40.8L27.2 46.5L20.8 46.5L20.8 40.8L18.6 42.0L15.8 37.5L20.8 34.0L16.9 31.8L16.4 37.9L11.1 37.7L11.1 35.2L6.1 38.0L2.9 32.5L7.9 29.6L5.7 28.3L8.2 23.6L13.7 26.2L13.7 21.8L8.2 24.4L5.7 19.7L7.9 18.4L2.9 15.5L6.1 10.0L11.1 12.8L11.1 10.3L16.4 10.1L16.9 16.2Z'),
  el_storm: b('M31 2 9 27h12l-6 19 25-27H27l8-17Z'),
  el_wild: b('M42 5C20 4 6 14 7 34l2 4c22 3 34-10 33-33Z') + p('M4 44 29 18'),
  aim_first: b('M12 4h27l-7 9 7 9H12Z') + p('M12 3v42M5 45h15') + s('M29 31l12 7-12 7Z'),
  aim_strong: b('M5 13l10 9 9-16 9 16 10-9-4 26H9Z') + p('M10 44h28') + c(24, 29, 3, 's'),
  aim_air: b('M4 31C6 15 18 5 45 5c-2 6-5 9-9 11 2 0 4 0 6-1-2 6-7 9-12 10 2 1 4 1 6 0-4 8-16 12-26 9-3 3-4 6-5 10l-4-1c0-5 1-9 3-12Z') + k('M13 29c5-6 12-11 20-14'),
  byroad: b('M25 24h18v18H25Z') + b('M22 16h24v9H22Z') + p('M5 44C12 30 4 18 13 4M17 44c4-9 1-14 1-19'),
  onroad: p('M5 44L15 4M43 44L33 4') + b('M14 22h20v16H14Z') + b('M11 15h26v8H11Z'),
  wake: b(star4(24, 22, 20, 0.26)) + b(star4(24, 22, 9, 0.3)) + p('M7 8l4 4M41 8l-4 4M7 37l4-4M41 37l-4-4'),
  asleep: b('M30 6A19 19 0 1 0 43 31 16 16 0 0 1 30 6Z') + p('M33 6h11L33 19h11'),
  hearth1: b(star4(24, 21, 15, 0.34)) + p('M7 30c0 9 8 14 17 14s17-5 17-14M7 30l-4-4M41 30l4-4') + p('M5 17C9 7 39 7 43 17'),
  hearth2: b(star4(24, 20, 13, 0.34)) + p('M8 27c0 9 7 13 16 13s16-4 16-13') + s('M24 40l4 7h-8ZM10 36l1 8-7-4ZM38 36l-1 8 7-4ZM4 24l3 6-7 0ZM44 24l-3 6h7Z'),
  hearth3: b(star4(24, 29, 13, 0.34)) + p('M8 33c0 8 7 12 16 12s16-4 16-12') + b(star4(24, 9, 8, 0.34)) + p('M11 11c0-3 5-6 7-6M37 11c0-3-5-6-7-6'),
} as const;
/** What becomes different when an ability takes a form: one sign for each way, so that the same sign always means the same. Bold, for it stands in the corner of a tile. */
const forms = {
  fm_three: b('M24 3l8 13h-5v7h-6v-7h-5Z') + b('M11 23l8 13h-5v9H8v-9H3Z') + b('M37 23l8 13h-5v9h-6v-9h-5Z'),
  fm_two: b('M8 5h12v38H8Z') + b('M28 5h12v38H28Z'),
  fm_again: p('M9 32A17 17 0 1 0 11 13') + s('M2 6l17 1-10 14Z'),
  fm_wide: b('M24 2l9 10h-6v8h8v-6l11 10-11 10v-6h-8v8h6l-9 10-9-10h6v-8h-8v6L2 24l11-10v6h8v-8h-6Z'),
  fm_long: b('M9 4h30c0 10-5 15-11 20 6 5 11 10 11 20H9c0-10 5-15 11-20C14 19 9 14 9 4Z') + s('M15 42c1-7 5-10 9-13 4 3 8 6 9 13ZM17 12h14c-2 4-5 7-7 9-2-2-5-5-7-9Z'),
  fm_burst: b('M24 1l5 11 11-6-3 12 10 5-10 6 4 12-12-4-5 10-6-10-12 4 4-12L1 24l10-6-4-12 12 6Z') + c(24, 24, 6, 's'),
  fm_frost: p('M24 3v42M6 13.500l36 21M42 13.500l-36 21M18 6l6 6 6-6M18 42l6-6 6 6M6 22l8-3-2-8M42 26l-8 3 2 8M42 22l-8-3 2-8M6 26l8 3-2 8'),
  fm_leaf: b('M44 4C22 3 8 12 9 30l2 4C32 37 45 26 44 4Z') + p('M4 44 30 17'),
  fm_follow: b('M15 4c5 0 8 5 7 11s-2 9-6 9-7-3-7-9S10 4 15 4Z') + b('M34 18c5 0 7 5 6 11s-3 9-7 9-6-4-5-10 1-10 6-10Z') + b('M11 28h9l-1 7h-7ZM28 41h9l-1 5h-6Z'),
  fm_end: b('M24 3c12 0 19 8 19 18 0 7-3 11-8 13v9H13v-9c-5-2-8-6-8-13C5 11 12 3 24 3Z') + c(16, 22, 4.5, 's') + c(32, 22, 4.5, 's') + p('M20 43v-6M28 43v-6'),
  fm_bolt: b('M31 1 8 27h13l-7 20 27-28H28l9-18Z'),
  fm_fast: b('M4 5l20 19L4 43V31l8-7-8-7Z') + b('M24 5l20 19-20 19V31l8-7-8-7Z'),
  fm_shield: b('M24 3l17 6v14c0 11-7 17-17 22C14 40 7 34 7 23V9Z') + k('M24 9v30'),
  fm_heart: b('M24 44C10 33 4 26 4 17 4 9 10 5 15 5c4 0 7 2 9 6 2-4 5-6 9-6 5 0 11 4 11 12 0 9-6 16-20 27Z'),
  fm_back: p('M5 5v38') + b('M24 6 9 24l15 18V31h20V17H24Z'),
  fm_pin: b('M9 3h30v10H30v10h7v6L24 46 11 29v-6h7V13H9Z'),
  fm_pool: b('M3 33c0-7 9-11 21-11s21 4 21 11-9 12-21 12S3 40 3 33Z') + p('M14 15c-3-4 3-6 0-11M24 15c-3-4 3-6 0-11M34 15c-3-4 3-6 0-11'),
  fm_flame: b('M25 2c3 9 15 12 15 27a16 16 0 0 1-32 0c0-6 3-10 5-14 1 5 2 7 5 7 3-7 2-13 7-20Z') + s('M24 23c4 5 7 7 7 11a7 7 0 0 1-14 0c0-4 3-6 7-11Z'),
  fm_tower: b('M8 4h8v6h4V4h8v6h4V4h8v14l-5 4v22H13V22l-5-4Z') + s('M20 44V33h8v11Z'),
  fm_wind: p('M3 16h26c8 0 8-11 1-11-4 0-6 3-5 6M3 26h35c9 0 9 12 1 12-4 0-6-3-5-6M3 36h18c7 0 7 9 1 9-3 0-4-2-4-4'),
  fm_eye: b('M2 24C8 13 15 8 24 8s16 5 22 16c-6 11-13 16-22 16S8 35 2 24Z') + c(24, 24, 8, 's') + c(24, 24, 3, 's'),
  fm_coin: o(24, 24, 20) + s('M24 11 35 24 24 37 13 24Z'),
  fm_daze: p('M24 25c0-3 5-3 5 1 0 6-11 6-12-1-1-9 9-14 17-9 9 6 7 20-3 24-13 5-26-5-25-18'),
  fm_paw: b('M24 21c8 0 15 8 15 15 0 6-5 8-9 7-4-1-8-1-12 0-4 1-9-1-9-7 0-7 7-15 15-15Z') + o(8, 19, 5) + o(18, 9, 5.5) + o(30, 9, 5.5) + o(40, 19, 5),
  fm_cut: b('M44 3C37 23 23 37 3 45 12 30 24 14 44 3Z') + p('M11 9l8 8M30 29l8 9'),
  fm_many: o(13, 14, 9) + o(35, 14, 9) + o(13, 35, 9) + o(35, 35, 9),
  fm_next: o(8, 35, 6) + o(40, 35, 6) + p('M8 24C11 7 37 7 40 22') + s('M47 17l-5 13-10-10Z'),
  fm_quake: p('M3 30h9l5-14 7 28 7-36 5 22h9'),
  fm_bite: b('M3 4h42v9l-7 11-7-11-7 13-7-13-7 11-7-11Z') + b('M3 45h42v-8l-8-9-6 9-7-9-7 9-6-9-8 9Z'),
  fm_inward: b('M2 12h10V5l11 19L12 43v-7H2Z') + b('M46 12H36V5L25 24l11 19v-7h10Z'),
} as const;
export const art = { ...drawn, ...other, ...forms } as const;
export const tint: Record<string, string> = {
  rootarrow: 'g|g', arrowrain: '|y', huntmark: 'yr', hunt: 'b', goldseam: '|y', risingcut: 'bg|dd', answer: 'w|y', shards: 'wbwbwb|y', inkline: 'pni', fullstop: '|p', strikeout: 'p|r',
  chapter: 'pip', punchbolt: '|y', anchorbolt: 'sy', onmymark: 'r', holdline: 'wwr|y', flareup: 'ryy|y', strike: 'r|y', wisp: 'b|dd', bonfire: 'r|y', haulin: 'sy', stitch: 's',
  lifeline: 'ssr', patchwork: 'gw', calledhome: 'sn|y', temper: 'ssn', rod: 'ys', greathammer: 'nws', fetch: 'gsssr', breath: 'r|y', swallow: 'rrswwb|d', ride: 'rr', leap: 'ny',
  seize: 'sb', howl: 's|d', fimbul: 'b', shadowstep: 'p', tradeplaces: 'py', blackout: 'iys', fourofhim: 'iiip', steady: '|r', bow: '|y', blade: 'syn', quill: 'b|d', autohit: 'w|yy',
  again: '|y', el_fire: 'r|y', el_frost: 'b', el_storm: 'p', el_wild: 'g', aim_first: 'r|y', aim_strong: 'y|r', aim_air: 'k', byroad: 'w', onroad: 'w', wake: 'yw', asleep: 's',
  hearth1: 'b', hearth2: 'b|yyyyy', hearth3: 'by', fm_three: 'yyy', fm_two: 'yy', fm_again: '|y', fm_wide: 'y', fm_long: 'w|yy', fm_burst: 'r|y', fm_leaf: 'g', fm_follow: 'yyy',
  fm_end: 'w|dd', fm_bolt: 'y', fm_fast: 'yy', fm_shield: 'b', fm_heart: 'r', fm_back: 'y', fm_pin: 's', fm_pool: 'p', fm_flame: 'r|y', fm_tower: 's|d', fm_eye: 'w|rd', fm_coin: 'y|w',
  fm_paw: 'sssss', fm_cut: 'w', fm_many: 'pppp', fm_next: 'yr|y', fm_bite: 'ww', fm_inward: 'yy',
};

/** An ability by its id. `dash` and `steady` are no abilities of the table and stand beside it. */
export const abilityPic = (id: AbilityId): UiIcon => id;
/** The same for one of the four keys of a Warden. */
export const slotPic = (hero: HeroId, slot: AbilitySlot): UiIcon => HEROES[hero].abilities['abcr'.indexOf(slot)];
export const elementPic = (e: ElementId): UiIcon => `el_${e}` as const;
/** What a tower looks for first, 0 to 2 (Tower.mode). */
export const MODE_PIC: readonly UiIcon[] = ['aim_first', 'aim_strong', 'aim_air'];

type Sign = keyof typeof forms;
const FORM: Record<string, Sign> = {
  // Linnea
  thicket: 'fm_leaf', threeshoots: 'fm_three', cloudburst: 'fm_wide', followingrain: 'fm_follow', moregame: 'fm_three', nowayback: 'fm_end', herd: 'fm_three', frostriders: 'fm_frost',
  // Saga
  goldwire: 'fm_long', goodasnew: 'fm_again', oncemore: 'fm_again', hardground: 'fm_burst', mirrorsteel: 'fm_wide', inherlee: 'fm_shield', dinnerservice: 'fm_wide', strongermended: 'fm_fast',
  // Rune
  doubleline: 'fm_two', wetink: 'fm_burst', ellipsis: 'fm_three', exclamation: 'fm_burst', pageone: 'fm_back', onceagain: 'fm_again', epilogue: 'fm_pool', errata: 'fm_again',
  // Tinn
  doubleload: 'fm_two', naileddown: 'fm_pin', longchain: 'fm_wide', clipped: 'fm_pin', allatonce: 'fm_tower', standingorder: 'fm_follow', reserves: 'fm_many', powderkegs: 'fm_burst',
  // Flint
  passiton: 'fm_next', whitehot: 'fm_flame', twostrokes: 'fm_two', slowburn: 'fm_long', outforawalk: 'fm_follow', badcompany: 'fm_burst', midsummer: 'fm_burst', beacon: 'fm_tower',
  // Naal
  fullnet: 'fm_many', tautthread: 'fm_pin', overlock: 'fm_many', drawstring: 'fm_inward', threecorners: 'fm_three', heartstring: 'fm_heart', lining: 'fm_shield', tailorsrush: 'fm_fast',
  // Tora
  thelongway: 'fm_next', livewire: 'fm_bolt', overload: 'fm_bolt', twoontheanvil: 'fm_two', weathervane: 'fm_again', betweentwo: 'fm_two', aftershocks: 'fm_quake', thunderhead: 'fm_bolt',
  // Embla
  bothclaws: 'fm_two', fromhighup: 'fm_burst', scorched: 'fm_pool', headwind: 'fm_wind', twoflavours: 'fm_two', pardon: 'fm_burst', wingbeats: 'fm_wind', motheriswatching: 'fm_eye',
  // Ylva
  fromonetothenext: 'fm_next', icecrown: 'fm_frost', shakeit: 'fm_bite', draghome: 'fm_back', backsturned: 'fm_daze', answered: 'fm_fast', thepack: 'fm_paw', longwinter: 'fm_long',
  // Ravn
  rightthrough: 'fm_cut', twoofhim: 'fm_two', fairtrade: 'fm_many', whichway: 'fm_daze', newmoon: 'fm_wide', lightfingers: 'fm_coin', longnight: 'fm_long', outonwings: 'fm_burst',
};
/** The small sign of a form, by its id. */
export const formPic = (id: string): UiIcon => FORM[id] ?? 'star';

/** the two that the Night Horde shows, under the names it has always asked for */
export const ABILITY_ICON: Record<HeroId, { q: UiIcon; r: UiIcon }> = rows({ linnea: { q: 'arrowrain', r: 'hunt' }, saga: { q: 'goldseam', r: 'shards' }, rune: { q: 'fullstop', r: 'chapter' }, tinn: { q: 'punchbolt', r: 'holdline' }, flint: { q: 'strike', r: 'bonfire' }, naal: { q: 'stitch', r: 'patchwork' }, tora: { q: 'calledhome', r: 'greathammer' }, embla: { q: 'breath', r: 'ride' }, ylva: { q: 'leap', r: 'fimbul' }, ravn: { q: 'shadowstep', r: 'fourofhim' } }, { q: 'steady', r: 'star' });
/** what they fight with, in three kinds */
export const ARMS: Record<HeroId, 'bow' | 'blade' | 'quill'> = rows({ linnea: 'bow', tinn: 'bow', flint: 'bow', naal: 'bow', saga: 'blade', rune: 'quill', tora: 'blade', embla: 'quill', ylva: 'blade', ravn: 'blade' }, 'bow');
