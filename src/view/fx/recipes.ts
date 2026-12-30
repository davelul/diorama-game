/**
 * What things look like when they happen. Everything is made of stuff that could lie in the cabinet: dust, lint, chitin, wood, brass, thread, soot.
 * `P` = particle materials, `T` = things that bounce, functions = events.
 */
import * as THREE from 'three';
import { PLAYER_COLORS } from '@/core/palette';
import type { EnemyId, HeroId, TowerId } from '@/sim/types';
import { FL } from './atlas';
import { col, rnd, vfxSettings } from './common';
import type { Core } from './core';
import type { DebrisDef } from './debris';
import { D } from './decals';
import { G, M, type SpriteDef } from './sprites';
import { RS, SH } from './shapes';

const BILLOW = [0, 1, 2, 3], WISP = [4, 5, 6, 7];
export const P = {
  /** dry dust kicked off the ground */ dust: { mode: M.SMOKE, frames: BILLOW, life: [0.5, 1.1], size: [0.28, 0.5], grow: 2.3, drag: 3.6, gravity: -0.25, opacity: 0.6, wind: 0.5, ground: G.SLIDE, spin: 0.5, stretch: 0.12 },
  /** low, wide dust that runs along the ground */ skirt: { mode: M.SMOKE, frames: BILLOW, life: [0.6, 1.3], size: [0.28, 0.72], grow: 2.1, drag: 3.1, gravity: -0.12, opacity: 0.46, wind: 0.35, ground: G.SLIDE, spin: 0.4, stretch: 0 },
  smoke: { mode: M.SMOKE, frames: BILLOW, life: [1.2, 2.2], size: [0.4, 0.7], grow: 2.8, drag: 1.7, gravity: -1.1, opacity: 0.6, wind: 0.9, turb: 0.12, spin: 0.35, color: '#6a635c', color2: '#2b2725' },
  soot: { mode: M.SMOKE, frames: BILLOW, life: [1, 1.9], size: [0.45, 0.8], grow: 2.6, drag: 1.9, gravity: -1.7, opacity: 0.78, wind: 0.9, turb: 0.15, spin: 0.5, color: '#4a4440', color2: '#141212', glow: 1 },
  steam: { mode: M.SMOKE, frames: WISP, life: [0.9, 1.7], size: [0.45, 0.8], grow: 2.6, drag: 2.1, gravity: -2.2, opacity: 0.5, wind: 0.8, turb: 0.12, spin: 0.4, stretch: 0.45, color: '#ffffff', color2: '#c9ced6' },
  mist: { mode: M.SMOKE, frames: WISP, life: [0.9, 1.6], size: [0.5, 0.8], grow: 2, drag: 2.7, gravity: 0.1, opacity: 0.4, wind: 0.4, ground: G.SLIDE, spin: 0.3, stretch: 0.35, color: '#f2f8ff', color2: '#a9c3dd' },
  wisp: { mode: M.SMOKE, frames: WISP, life: [0.8, 1.5], size: [0.16, 0.26], grow: 3.2, drag: 1.6, gravity: -1.3, opacity: 0.4, wind: 0.9, turb: 0.1, spin: 0.6, stretch: 0.4, color: '#d8d4cf', color2: '#77706a' },
  sulphur: { mode: M.SMOKE, frames: WISP, life: [0.7, 1.4], size: [0.25, 0.42], grow: 2.8, drag: 2.2, gravity: -1.4, opacity: 0.6, wind: 0.8, turb: 0.12, spin: 0.5, color: '#efe6cf', color2: '#a8977a' },
  lavender: { mode: M.SMOKE, frames: WISP, life: [1.3, 2.3], size: [0.5, 0.8], grow: 2.1, drag: 1.5, gravity: -0.12, opacity: 0.42, wind: 0.35, turb: 0.2, ground: G.SLIDE, spin: 0.35, color: '#c9b4e6', color2: '#6f5a96' },
  powder: { mode: M.CARD, frames: [FL.POWDER], life: [0.8, 1.6], size: [0.22, 0.45], grow: 1.7, drag: 2.6, gravity: 0.5, opacity: 0.9, wind: 0.5, turb: 0.15, spin: 1.5, color: '#e9dfc6', color2: '#b99a5a' },
  lint: { mode: M.CARD, frames: [FL.LINT, FL.LINT2, FL.LINT], life: [1.4, 2.8], size: [0.12, 0.26], drag: 2.6, gravity: 1.7, opacity: 0.95, wind: 0.6, turb: 0.28, spin: 2.2, ground: G.LIE, color: '#cfc6ba', color2: '#8f867b' },
  fibre: { mode: M.CARD, frames: [FL.FIBRE, FL.CURL, FL.FIBRE], life: [1.5, 3], size: [0.12, 0.24], drag: 3, gravity: 1.5, wind: 0.6, turb: 0.3, spin: 3, ground: G.LIE, color: '#d9d0c3' },
  scale: { mode: M.CARD, frames: [FL.SCALE, FL.SCALE2], life: [1.6, 3.2], size: [0.055, 0.11], drag: 2.8, gravity: 1.5, wind: 0.5, turb: 0.4, spin: 6, ground: G.LIE, color: '#d8bf8a', color2: '#8a6a3c' },
  sawdust: { mode: M.CARD, frames: [FL.POWDER, FL.PAPER, FL.FOIL], life: [0.9, 1.8], size: [0.03, 0.075], drag: 1.6, gravity: 5, wind: 0.2, turb: 0.08, spin: 8, ground: G.LIE, color: '#e6c48e', color2: '#c2935a' },
  curl: { mode: M.CARD, frames: [FL.SHAVING], life: [1.6, 3], size: [0.11, 0.2], drag: 1.2, gravity: 5, wind: 0.2, turb: 0.1, spin: 6, ground: G.LIE, color: '#ecca94', color2: '#b98a52' },
  paper: { mode: M.CARD, frames: [FL.PAPER], life: [1.8, 3.4], size: [0.09, 0.17], drag: 2.2, gravity: 2, wind: 0.5, turb: 0.45, spin: 4, ground: G.LIE, color: '#f6ecd6', color2: '#5a4632' },
  foil: { mode: M.CARD, frames: [FL.FOIL], life: [0.8, 1.7], size: [0.04, 0.09], drag: 1.8, gravity: 2.6, wind: 0.3, turb: 0.3, spin: 11, ground: G.LIE, color: '#ffcf6a', color2: '#d99a35' },
  petal: { mode: M.CARD, frames: [FL.PETAL, FL.PETAL2], life: [2, 3.6], size: [0.1, 0.17], drag: 2.4, gravity: 1.7, wind: 0.6, turb: 0.5, spin: 4, ground: G.LIE, color: '#ffe3ea', color2: '#ee9db4' },
  leaf: { mode: M.CARD, frames: [FL.BIRCH, FL.OAK, FL.WILLOW], life: [1.6, 3.2], size: [0.12, 0.2], drag: 2, gravity: 2.2, wind: 0.6, turb: 0.5, spin: 5, ground: G.LIE, color: '#d9a441', color2: '#8c4a1e' },
  rime: { mode: M.CARD, frames: [FL.SNOW, FL.CLUMP, FL.FOIL], life: [0.8, 1.8], size: [0.06, 0.13], drag: 2.2, gravity: 1.9, wind: 0.4, turb: 0.35, spin: 4, ground: G.LIE, color: '#ffffff', color2: '#bcd8f2' },
  note: { mode: M.SPRITE, frames: [FL.NOTE, FL.NOTE, FL.NOTES], life: [1.1, 1.8], size: [0.17, 0.25], drag: 1.6, gravity: -0.5, turb: 0.22, wind: 0.3, spin: 0.35, color: '#3a2a1e', opacity: 0.95 },
  noteBrass: { mode: M.CARD, frames: [FL.NOTE, FL.NOTES], life: [1.1, 1.9], size: [0.17, 0.25], drag: 1.6, gravity: -0.7, turb: 0.3, wind: 0.3, spin: 1.1, color: '#ffd37a', color2: '#d99a35' },
  drop: { mode: M.SPRITE, frames: [FL.DROP], life: [0.5, 0.9], size: [0.03, 0.075], gravity: 13, ground: G.BOUNCE, color: '#e4f2fa', opacity: 0.85 },
  crown: { mode: M.SPRITE, frames: [FL.CROWN], life: [0.25, 0.36], size: [0.22, 0.3], grow: 1.9, color: '#eaf6fc', opacity: 0.8 },
  foam: { mode: M.CARD, frames: [FL.CLUMP], life: [0.5, 0.9], size: [0.1, 0.2], drag: 1.2, gravity: 9, spin: 3, ground: G.LIE, color: '#ffffff', opacity: 0.8 },
  // light
  spark: { mode: M.SPARK, life: [0.3, 0.75], size: [0.018, 0.032], gravity: 13, ground: G.BOUNCE, stretch: 0.045, color: '#ffe2a8', color2: '#ff6a14', glow: 9 },
  finespark: { mode: M.SPARK, life: [0.14, 0.32], size: [0.014, 0.022], gravity: 6, drag: 3, stretch: 0.05, color: '#fff2d0', color2: '#ffa030', glow: 9 },
  cold: { mode: M.SPARK, life: [0.12, 0.3], size: [0.014, 0.022], gravity: 5, drag: 3.5, stretch: 0.05, color: '#eaf4ff', color2: '#5a9cff', glow: 10 },
  ember: { mode: M.SPARK, life: [0.9, 2.1], size: [0.018, 0.034], gravity: -1.7, drag: 1.5, turb: 0.35, wind: 1, stretch: 0.03, color: '#ffc46a', color2: '#ff3c08', glow: 8 },
  flare: { mode: M.GLOW, life: [0.1, 0.16], size: [0.5, 0.7], grow: 1.5, color: '#ffd9a0', color2: '#ff8a30', glow: 2.6 },
  halo: { mode: M.GLOW, life: [0.5, 0.8], size: [0.8, 1.1], grow: 1.4, color: '#ffc27a', color2: '#ff7a20', glow: 0.5 },
  glint: { mode: M.SPRITE, frames: [FL.GLINT], life: [0.22, 0.4], size: [0.16, 0.3], color: '#ffe9b8', glow: 3.4 },
  needles: { mode: M.SPRITE, frames: [FL.NEEDLES], life: [0.1, 0.16], size: [0.36, 0.5], grow: 1.6, color: '#fff0cc', glow: 4 },
  flame: { mode: M.FLAME, life: [0.4, 0.75], size: [0.3, 0.52], grow: 0.8, gravity: -1.2, drag: 1.5, turb: 0.06, wind: 0.35, stretch: 0.72, color: '#ffa02e', color2: '#e2350a', glow: 1.15 },
  firefly: { mode: M.GLOW, life: [0.8, 1.4], size: [0.09, 0.14], gravity: -0.5, drag: 1, turb: 0.4, color: '#ffe9a0', color2: '#ffc040', glow: 5 },
} satisfies Record<string, SpriteDef>;

export const T = {
  chip: { shape: SH.CHIP, size: [0.12, 0.24], rest: 0.05, bounce: 0.4, life: [1.3, 2.6] },
  splinter: { shape: SH.SPLINTER, size: [0.2, 0.46], rest: 0.05, bounce: 0.36, life: [1.6, 3], aspect: [0.8, 0.8, 1] },
  sliver: { shape: SH.SPLINTER, size: [0.1, 0.2], rest: 0.05, bounce: 0.3, life: [0.9, 1.8], aspect: [0.7, 0.7, 1] },
  shaving: { shape: SH.SHAVING, size: [0.2, 0.34], rest: 0.2, bounce: 0.25, drag: 0.8, life: [1.6, 3] },
  bead: { shape: SH.BEAD, size: [0.12, 0.17], rest: 0.5, bounce: 0.62, life: [1.6, 3] },
  button: { shape: RS.NBUTTON, rich: true, size: [0.13, 0.19], rest: 0.17, bounce: 0.5, life: [2, 3.6] },
  brass: { shape: RS.BUTTON, rich: true, size: [0.13, 0.17], rest: 0.17, bounce: 0.5, life: [1.8, 3.2] },
  coin: { shape: SH.COINLET, size: [0.12, 0.15], rest: 0.16, bounce: 0.5, life: [1.2, 1.8] },
  sequin: { shape: SH.SEQUIN, size: [0.08, 0.13], rest: 0.08, bounce: 0.35, drag: 1.4, life: [1.3, 2.4] },
  ice: { shape: SH.ICE, size: [0.12, 0.26], rest: 0.12, bounce: 0.45, life: [0.9, 1.7] },
  pebble: { shape: SH.PEBBLE, size: [0.07, 0.17], rest: 0.34, bounce: 0.34, life: [1.2, 2.4] },
  pin: { shape: SH.PIN, size: [0.4, 0.55], rest: 0.08, bounce: 0.45, life: [1.8, 3.2] },
  scrap: { shape: SH.SCRAP, size: [0.16, 0.3], rest: 0.06, bounce: 0.05, drag: 2.4, gravity: 9, spin: 8, life: [1.6, 3] },
  patch: { shape: RS.PATCH, rich: true, size: [0.34, 0.46], rest: 0.08, bounce: 0.08, drag: 2, gravity: 9, spin: 7, life: [2.2, 3.4] },
} satisfies Record<string, DebrisDef>;

export const PLAYER = PLAYER_COLORS;
export const BUTTONS = ['#c8432f', '#e9dcc0', '#2f6f8f', '#e0a83c', '#4f7a52', '#7b3f5c'];
export const BRASS = '#eab04a', BRASS_DEEP = '#b97a24', ENAMEL = '#bf2a1c', THREAD = '#c21f22', MUSIC = '#f3dca6';
/** colour sets for toss() */
const set = (a: readonly string[]): THREE.Color[] => a.map((x) => new THREE.Color(x));
export const C_BUTTONS = set(BUTTONS), C_BEADS = set(['#c8432f', '#3b7fa0', '#e6b84a', '#f1e8d4', '#5f8a4a', '#7b3f5c']);
const pick = <A>(a: readonly A[]): A => a[(Math.random() * a.length) | 0];

/** what each pest leaves behind */
interface Remains { chip: string; chip2: string; lint: string; lint2: string; scale?: [string, string]; chips: number; lints: number; scales: number; smoke: string; thing?: DebrisDef; n?: number; size: number }
export const PEST: Record<EnemyId, Remains> = {
  silverfish: { chip: '#aeb9c4', chip2: '#6d7a88', lint: '#cfd6dc', lint2: '#8b98a5', scale: ['#e8f0f6', '#93a6b8'], chips: 2, lints: 1, scales: 7, smoke: '#c9cfd4', size: 0.7 },
  beetle: { chip: '#3d2618', chip2: '#c48a48', lint: '#a88a68', lint2: '#5e4631', scale: ['#e2b469', '#7a4a26'], chips: 4, lints: 2, scales: 4, smoke: '#bfae98', size: 1 },
  dustbunny: { chip: '#9c948a', chip2: '#6f675f', lint: '#cbc3b8', lint2: '#8a8178', chips: 0, lints: 16, scales: 0, smoke: '#c8c0b5', size: 1.4 },
  dustling: { chip: '#9c948a', chip2: '#6f675f', lint: '#cbc3b8', lint2: '#8a8178', chips: 0, lints: 7, scales: 0, smoke: '#c8c0b5', size: 0.8 },
  moth: { chip: '#b8975c', chip2: '#6e522d', lint: '#e5d5b0', lint2: '#a5884f', scale: ['#f0d9a4', '#a8823f'], chips: 0, lints: 3, scales: 16, smoke: '#e2d3b2', size: 0.95 },
  pillbug: { chip: '#5a6675', chip2: '#8fa0ae', lint: '#9aa3ab', lint2: '#5d666f', chips: 7, lints: 1, scales: 0, smoke: '#b3b6b8', size: 1.15 },
  ant: { chip: '#2c1710', chip2: '#6b3420', lint: '#8a6f5c', lint2: '#4a3528', chips: 3, lints: 1, scales: 0, smoke: '#bcab99', size: 0.75 },
  earwig: { chip: '#7c3b1a', chip2: '#c97a34', lint: '#b08b66', lint2: '#6b4629', chips: 4, lints: 1, scales: 2, scale: ['#d08a45', '#6e3515'], smoke: '#bfa98f', size: 1 },
  larva: { chip: '#efe3c8', chip2: '#b99f74', lint: '#b8503a', lint2: '#e6cfa4', chips: 1, lints: 10, scales: 0, smoke: '#d2c2aa', size: 1.05 },
  woodworm: { chip: '#8a5a30', chip2: '#e0b679', lint: '#e2c08c', lint2: '#a87a45', chips: 3, lints: 1, scales: 0, smoke: '#dcc096', thing: { shape: SH.SHAVING, size: [0.2, 0.32], rest: 0.2, bounce: 0.2, drag: 0.8, life: [1.6, 3] }, n: 4, size: 1 },
  weevil: { chip: '#5d6a24', chip2: '#c2a13a', lint: '#a8a070', lint2: '#5f5c33', scale: ['#b5c24e', '#4c5a1e'], chips: 5, lints: 1, scales: 5, smoke: '#bdb594', size: 1.1 },
  mold: { chip: '#7d9468', chip2: '#c9d6a6', lint: '#c5d2ac', lint2: '#6f8258', chips: 0, lints: 7, scales: 0, smoke: '#a9ba8e', size: 1.7 },
  hornet: { chip: '#e09a1e', chip2: '#2a1a10', lint: '#d9b25a', lint2: '#6b4a1c', scale: ['#ffe9b0', '#c9a050'], chips: 6, lints: 1, scales: 5, smoke: '#d6bf90', size: 1.15 },
  stag: { chip: '#35151a', chip2: '#8a3a2a', lint: '#8d7a68', lint2: '#4c3a30', chips: 14, lints: 3, scales: 0, smoke: '#b3a08c', size: 1.9 },
  spiderling: { chip: '#4c3a2c', chip2: '#94744f', lint: '#e9e6df', lint2: '#a79d90', chips: 2, lints: 2, scales: 0, smoke: '#c4b8a8', size: 0.65 },
  spider: { chip: '#4c3a2c', chip2: '#94744f', lint: '#f0ede6', lint2: '#a79d90', chips: 22, lints: 22, scales: 0, smoke: '#c4b8a8', size: 3 },
  centipede: { chip: '#a8481c', chip2: '#e39a3e', lint: '#c49a72', lint2: '#6b3c20', chips: 28, lints: 8, scales: 0, smoke: '#c9ac8c', size: 2.6 },
  mouse: { chip: '#8a7c70', chip2: '#d8b0a0', lint: '#a89a8c', lint2: '#6d6058', chips: 0, lints: 40, scales: 0, smoke: '#c2b7aa', thing: { shape: RS.NBUTTON, rich: true, size: [0.18, 0.28], rest: 0.17, bounce: 0.5, life: [2.4, 4] }, n: 14, size: 3.6 },
  hawkmoth: { chip: '#3b2c36', chip2: '#d9a03c', lint: '#cdb98e', lint2: '#574553', scale: ['#f0c766', '#4a3644'], chips: 6, lints: 12, scales: 60, smoke: '#cbb794', size: 3 },
};

// ---------------------------------------------------------------- hits
export function hit(c: Core, src: string, x: number, y: number, z: number, crit: boolean, r: Remains | undefined, few: boolean): void {
  const k = few ? 0.45 : 1; const chip = r ? col(Math.random() < 0.6 ? r.chip : r.chip2) : col('#7a5a3c'), s = 0.75 + Math.min(0.5, (r?.size ?? 1) * 0.2);
  switch (src) {
    case 'arrow': case 'bolt': case 'needle':
      if (r && r.chips) c.toss(T.chip, src === 'bolt' ? 2 : 1, x, y, z, 2.2, 3, chip, chip, 0.62 * s); else if (r) c.puff(P.lint, 2 * k, x, y, z, 1.6, 1.2, 0.1, 0.7, col(r.lint), col(r.lint2));
      if (!few) { if (Math.random() < 0.5) c.puff(P.dust, 1, x, y, z, 0.8, 0.6, 0.05, 0.3, col(r?.smoke ?? '#cdbfa6'), null, 0, 0.5); if (src !== 'needle') c.toss(T.sliver, 1, x, y, z, 1.8, 2.6, col('#d8b27c'), col('#a87842'), 0.8); }
      if (src === 'bolt') c.puff(P.finespark, 4 * k, x, y, z, 5, 2.5, 0.05); break;
    case 'fire': if (Math.random() < 0.6 * k) { c.puff(P.ember, 1, x, y + 0.2, z, 0.5, 1.2, 0.2, 0.9); if (Math.random() < 0.4) c.puff(P.wisp, 1, x, y + 0.2, z, 0.2, 0.6, 0.1, 0.9, col('#8a8078'), col('#332e2b')); } break;
    case 'blast': c.puff(P.dust, 1, x, y, z, 1, 1, 0.1, 0.7, c.dust); if (r?.chips) c.toss(T.chip, 1, x, y, z, 2.6, 3.6, chip, chip, 0.7 * s); break;
    case 'frost': c.puff(P.rime, 2 * k, x, y, z, 1.4, 1.4, 0.15, 0.9); if (!few) c.toss(T.ice, 1, x, y, z, 1.6, 2.6, col('#d8efff'), col('#ffffff'), 0.55); break;
    case 'beam': c.puff(P.finespark, 1.6 * k, x, y, z, 3.4, 2.6, 0.04, 0.9); if (Math.random() < 0.16) c.puff(P.wisp, 1, x, y, z, 0.2, 0.7, 0.05, 0.5, col('#a59c94'), col('#3d3834'), 0, 0.7); if (Math.random() < 0.35) c.puff(P.flare, 1, x, y, z, 0, 0, 0, 0.55); break;
    case 'spark': c.puff(P.cold, 5 * k, x, y, z, 5, 3, 0.05); break;
    case 'smoke': if (Math.random() < 0.35 * k) c.puff(P.lavender, 1, x, y, z, 0.4, 0.4, 0.2, 0.5, null, null, 0, 0.6); break;
    case 'melee': c.puff(P.finespark, 4 * k, x, y, z, 4, 2.5, 0.05); if (r?.chips) c.toss(T.chip, 1, x, y, z, 2, 2.6, chip, chip, 0.6 * s); break;
    case 'thorn': c.toss(T.sliver, 1, x, y, z, 1.6, 2.4, col('#8a5a33'), col('#caa06a'), 0.9); break;
    case 'mech': c.puff(P.dust, 2 * k, x, y, z, 2, 1.6, 0.2, 0.9, c.dust); if (r?.chips) c.toss(T.chip, 1, x, y, z, 3, 4, chip, chip, 0.7 * s); break;
  }
  if (crit) { c.sprites.emit(P.needles, x, y, z, 0, 0, 0, 0.9); c.puff(P.spark, 5, x, y, z, 4.5, 4, 0.05, 0.9); c.puff(P.foil, 3, x, y, z, 2.4, 2.4, 0.05); if (!few) c.flash(x, y + 0.2, z, '#ffcf80', 3.5, 4, 0.12); }
}

/** a pest comes apart into dust, lint and small parts */
export function death(c: Core, type: EnemyId, x: number, y: number, z: number, scale: number, few: boolean): void {
  const r = PEST[type], s = r.size * scale, k = few ? 0.5 : 1, big = s > 2.2, h = y + 0.3 * s; const a = col(r.chip), b = col(r.chip2), l1 = col(r.lint), l2 = col(r.lint2);
  c.puff(P.dust, (big ? 14 : 2.4) * k, x, big ? h : y + 0.08, z, 1.5 + s * 0.6, big ? 0.9 + s * 0.3 : 0.35, 0.16 * s, big ? 0.36 + 0.24 * s : 0.24 + 0.2 * s, col(r.smoke), null, 0, big ? 1.3 : 0.7);
  if (r.chips) c.toss(T.chip, r.chips * k, x, h, z, 1.8 + s * 0.7, 3.4 + s * 0.6, a, b, 1.05 + s * 0.22);
  if (r.chips > 2 && !few) c.toss(T.chip, r.chips * 0.4, x, h, z, 1.6 + s * 0.6, 3 + s * 0.6, b, a, 0.85 + s * 0.16);
  if (r.lints) { c.puff(P.lint, r.lints * k, x, h, z, 2.4 + s * 0.4, 2 + s * 0.4, 0.2 * s, 0.75 + s * 0.24, l1, l2); c.puff(P.fibre, Math.min(8, 1 + r.lints * 0.3) * k, x, h, z, 2.2, 2, 0.15 * s, 1, l1, l2); }
  if (r.scale) { c.puff(P.scale, r.scales * k, x, h, z, 2.4 + s * 0.3, 2.2 + s * 0.3, 0.2 * s, 0.9 + s * 0.2, col(r.scale[0]), col(r.scale[1])); if (r.scales > 10) c.puff(P.powder, r.scales * 0.18 * k, x, h, z, 1.2, 0.8, 0.2 * s, 1 + s * 0.25, col(r.scale[0]), col(r.scale[1])); }
  if (r.thing) c.toss(r.thing, (r.n ?? 3) * k, x, h, z, 2.4 + s * 0.4, 4 + s * 0.4, type === 'mouse' ? C_BUTTONS : col('#ecca94'), type === 'mouse' ? undefined : col('#b98a52'));
  if (type === 'mold') { c.puff(P.powder, 10 * k, x, h, z, 1.6, 1.4, 0.4, 1.6, col('#dfe6b6'), col('#7d9468')); c.puff(P.lavender, 5 * k, x, h, z, 1.4, 0.8, 0.4, 1.2, col('#a9ba8e'), col('#5f7048')); }
  if (type === 'spider' || type === 'spiderling') c.puff({ ...P.lint, frames: [FL.WEB] }, type === 'spider' ? 8 : 1, x, h, z, 2.4, 2, 0.3, 1.8, col('#ffffff'));
  if (big) bossFall(c, r, x, h, z, s);
}
function bossFall(c: Core, r: Remains, x: number, y: number, z: number, s: number): void {
  c.flash(x, y + 1, z, '#ffdca8', 26, 13, 0.5); groundWave(c, x, z, 6 + s, c.dust, 1); for (let i = 0; i < 5; i++) c.later(0.12 + i * 0.16, () => { const a = Math.random() * 6.28, d = Math.random() * s * 0.6, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; c.puff(P.dust, 5, px, y, pz, 2.4, 2, 0.3, 1.6, col(r.smoke), null, 0, 1.2); c.puff(P.lint, 8, px, y, pz, 3, 3, 0.4, 1.3, col(r.lint), col(r.lint2)); c.toss(T.brass, 3, px, y, pz, 3, 6, col(BRASS)); c.toss(T.button, 2, px, y, pz, 3, 6, C_BUTTONS); });
}

// ---------------------------------------------------------------- blasts
/** dust racing outward over the ground: the backbone of every heavy hit */
export function groundWave(c: Core, x: number, z: number, r: number, color: THREE.Color, k = 1): void {
  c.wheel(P.skirt, (8 + r * 3.2) * k, x, z, Math.min(0.5, r * 0.2), 0.16, r * 2.9, 0.35, 0, 0.62 + r * 0.11, color, null, 0, 1);
  c.decals.add(D.RING, x, z, r * 1.12, color, 0.55 + r * 0.05, { alpha: 0.8 });
}
export function mortar(c: Core, x: number, y: number, z: number, r: number, bead: boolean): void {
  const q = Math.max(0.6, r / 2.4); groundWave(c, x, z, r, c.dust, bead ? 0.5 : 0.85);
  c.puff(P.dust, bead ? 3 : 7, x, y + 0.2, z, 1.4 * q, 3.4 * q, 0.25, 1.15 * q, c.dust, null, 0, 0.95); c.puff(P.soot, bead ? 1 : 2.5, x, y + 0.3, z, 0.9, 2.6 * q, 0.2, 0.9 * q);
  if (bead) c.toss(T.bead, 7, x, y + 0.2, z, 4.2 * q, 5.4, C_BEADS, undefined, 0.95); else { c.toss(T.button, 5, x, y + 0.2, z, 3.8 * q, 6, C_BUTTONS); c.toss(T.brass, 2, x, y + 0.2, z, 3.4 * q, 6, col(BRASS)); }
  c.toss(T.pebble, 5, x, y + 0.15, z, 3.6 * q, 4.6, c.dustDark); c.puff(P.spark, 7, x, y + 0.2, z, 5 * q, 5, 0.1); c.puff(P.flare, 1, x, y + 0.35, z, 0, 0, 0, 1.9 * q);
  c.decals.add(D.SCORCH, x, z, r * 0.62, c.dustDark, 5.5, { alpha: bead ? 0.45 : 0.72, p: 0 }); c.flash(x, y + 0.9, z, '#ffb566', 9 * q, 5 + r, 0.2);
}
export function ironSlam(c: Core, x: number, y: number, z: number, r: number): void {
  groundWave(c, x, z, r, c.dust, 1.25); c.later(0.07, () => c.wheel(P.skirt, 14, x, z, r * 0.5, 0.2, r * 1.3, 0.9, 0, 1.1, c.dust)); c.decals.add(D.CRACK, x, z, r * 1.05, c.dustDark, 6.5, { alpha: 0.95 });
  c.wheel(P.steam, 9, x, z, 0.75, 0.15, 3.6, 1.6, 0, 0.75, null, null, 0, 0.7); c.puff(P.steam, 3, x, y + 0.4, z, 0.8, 2.6, 0.5, 0.8, null, null, 0, 0.7); c.toss(T.pebble, 14, x, y + 0.15, z, 5, 7, c.dustDark, c.dust, 1.25); c.toss(T.splinter, 4, x, y + 0.15, z, 4, 6, col('#c99a62'), col('#8a5a33')); c.puff(P.spark, 16, x, y + 0.2, z, 7, 5, 0.3, 1.1);
  c.flash(x, y + 1, z, '#ffc98a', 12, 9, 0.22);
}
/** flames roll outward from a centre (Bonfire, Last Match) */
export function bonfire(c: Core, x: number, z: number, r: number): void {
  const y = c.y(x, z); c.flash(x, y + 1.6, z, '#ff9a3c', 60, r * 2.3, 0.75, 0.25); c.decals.add(D.SCORCH, x, z, r * 0.95, col('#5a3a26'), 9, { alpha: 0.95, p: 1 }); c.decals.add(D.RING, x, z, r * 1.08, col('#ff7a26'), 0.6, { alpha: 1, p: 2.4 });
  for (let i = 0; i < 4; i++) c.later(i * 0.055, () => { // the front runs outward in uneven tongues: a tall one with small ones leaning on it
    for (let n = c.sprites.count(5 + i * 3); n > 0; n--) { const a = Math.random() * 6.2832, d = 0.4 + i * r * 0.24 * rnd(0.7, 1.2), v = r * rnd(0.5, 1.25); for (let q = 0; q < 3; q++) { const b = a + (q ? rnd(-0.3, 0.3) / (0.6 + d * 0.3) : 0), e = d + (q ? rnd(-0.3, 0.3) : 0), px = x + Math.cos(b) * e, pz = z + Math.sin(b) * e; c.sprites.emit(P.flame, px, c.y(px, pz) + 0.05, pz, Math.cos(b) * v, q ? 1 : 2.2, Math.sin(b) * v, (q ? rnd(0.8, 1.3) : rnd(1.7, 2.5)) - i * 0.12, null, null, 0, q ? 0.9 : 1.25); } }
  });
  c.puff(P.flame, 10, x, y + 0.2, z, 1.2, 3.4, 0.7, 2.7, null, null, 0, 1.3); c.wheel(P.soot, 13, x, z, r * 0.42, 0.7, r * 0.62, 2.1, 0.4, 1.7, null, null, 0.16); c.puff(P.soot, 6, x, y + 1.2, z, 1.2, 3.8, 0.8, 1.9, null, null, 0.1);
  c.puff(P.ember, 44, x, y + 0.4, z, r * 0.95, 4.2, 1, 1.15); c.puff(P.spark, 34, x, y + 0.5, z, r * 1.5, 6.5, 0.4, 1.2); c.puff(P.halo, 1, x, y + 1, z, 0, 0, 0, 4.6);
}
export function frostPulse(c: Core, x: number, z: number, r: number): void {
  c.decals.add(D.FROSTRING, x, z, r, col('#cfe6fa'), 1.5, { alpha: 0.85 }); c.wheel(P.mist, 9 + r * 2.4, x, z, 0.7, 0.18, r * 2.2, 0.15, 0.5, 0.95 + r * 0.06); c.wheel(P.rime, 9 + r * 2, x, z, 0.8, 0.5, r * 1.6, 1.5, 1.2, 1.05); const y = c.y(x, z); c.puff(P.rime, 7, x, y + 2.4, z, 1.6, 1.6, 0.6, 1.1); c.flash(x, y + 1.6, z, '#a9d2ff', 5, r + 2, 0.35);
}
/** crystals burst out of the ground round a frozen spot */
export function musicPulse(c: Core, x: number, z: number, r: number, lullaby: boolean): void {
  const cc = col(lullaby ? '#cdd4f2' : MUSIC); c.decals.add(D.STAVES, x, z, r, cc, 1.5, { alpha: 0.9 }); const y = c.y(x, z); c.wheel(lullaby ? P.note : P.noteBrass, 3.4, x, z, 0.7, 2.1, 1.5, 1.6, 0.9, 1, lullaby ? col('#5b6294') : null, null, 0.2); void y;
}
export function splash(c: Core, x: number, y: number, z: number, s: number): void {
  const f = c.plop(x, z, 0.35 + s * 0.4, Math.min(5, s * 1.1)), q = f === 'water' ? 0.6 : 1; // the solver throws its own droplets
  if (f === 'lava') { c.puff(P.spark, 9 * s, x, y + 0.05, z, 2.4 * s, 4 * Math.sqrt(s), 0.05, 1.2); c.puff(P.flame, 2, x, y, z, 0.4, 0.8, 0.1, 0.8 * s); c.puff(P.soot, 1, x, y + 0.2, z, 0.3, 1, 0.1, 0.45 * s); return; }
  c.sprites.emit(P.crown, x, y + 0.2 * s * q, z, 0, 0.4, 0, s * q); c.puff(P.drop, 7 * q, x, y + 0.05, z, 1.8 * s, 3.4 * Math.sqrt(s), 0.05, s); if (f !== 'water') c.decals.add(D.RIPPLE, x, z, 1.1 * s, col('#e6f3f8'), 0.9, { alpha: 0.5 }).y = y;
}

// ---------------------------------------------------------------- building
export function build(c: Core, x: number, z: number, big: boolean): void {
  const y = c.y(x, z); c.wheel(P.skirt, 12, x, z, 0.9, 0.15, 3, 0.4, 0, 0.9, c.dust); c.decals.add(D.RING, x, z, 2.5, c.dust, 0.6, { alpha: 0.6 });
  for (let i = 0; i < (big ? 5 : 4); i++) c.later(i * 0.13, () => { // hammer knocks around the frame
    const a = i * 2.1 + Math.random(), px = x + Math.cos(a) * 0.95, pz = z + Math.sin(a) * 0.95, py = y + 0.4 + i * 0.45; c.puff(P.finespark, 6, px, py, pz, 4, 2.4, 0.04, 1.1); c.puff(P.sawdust, 13, px, py, pz, 1.6, 1.8, 0.1); c.toss(T.sliver, 2, px, py, pz, 2, 3, col('#e2ba80'), col('#a87842')); c.puff(P.curl, 1.4, px, py, pz, 1.3, 2.2, 0.1); if (!i) c.toss(T.pin, 2, px, py, pz, 1.8, 4, C_BUTTONS); c.puff(P.dust, 1, px, py, pz, 0.5, 0.4, 0.1, 0.8, col('#ecd6ae'), null, 0, 0.8); });
}
export function upgrade(c: Core, x: number, z: number, level: number): void {
  const y = c.y(x, z), top = level >= 4, k = top ? 1.7 : 1; c.decals.add(D.RING, x, z, top ? 4 : 2.8, col(BRASS), 0.75, { alpha: 1, p: 0.7 }); c.wheel(P.foil, 20 * k, x, z, 1.25, 0.25, 0.6, 4.2, 2.6, 1.15); c.wheel(P.foil, 12 * k, x, z, 1, 0.8, 0.8, 5, -2.2, 0.9, null, null, 0.12); c.toss(T.sequin, 6 * k, x, y + 1.2, z, 2.2, 5, col(BRASS), col(BRASS));
  c.wheel(P.glint, 5 * k, x, z, 0.9, 1.6, 0.4, 1.2, 0.6, 1, null, null, 0.25); c.puff(P.finespark, 12 * k, x, y + 1.4, z, 3.5, 4, 0.4); c.flash(x, y + 2.2, z, '#ffd98a', 9 * k, 7, 0.45); c.puff(P.sawdust, 10, x, y + 1, z, 2, 2.4, 0.6);
  if (top) { c.toss(T.brass, 5, x, y + 2, z, 2.6, 6, col(BRASS)); c.later(0.18, () => c.decals.add(D.RING, x, z, 3, col(BRASS), 0.7, { alpha: 0.7, p: 0.7 })); }
}
export function sell(c: Core, x: number, z: number, gold: number): void {
  const y = c.y(x, z); c.wheel(P.skirt, 10, x, z, 0.8, 0.15, 3.4, 0.4, 0, 0.75, c.dust); c.puff(P.dust, 2, x, y + 0.6, z, 1.6, 1, 0.5, 0.8, c.dust, null, 0, 0.7); c.toss(T.splinter, 9, x, y + 1.2, z, 3, 4.6, col('#c99a62'), col('#8a5a33')); c.puff(P.sawdust, 20, x, y + 1, z, 2.4, 2.4, 0.6); c.toss(T.coin, Math.min(14, 4 + gold / 12), x, y + 1, z, 2.2, 6.5, col(BRASS));
}
export function broke(c: Core, x: number, z: number): void {
  const y = c.y(x, z); c.wheel(P.skirt, 15, x, z, 0.5, 0.2, 4, 0.7, 0, 1.05, c.dust); c.toss(T.splinter, 16, x, y + 0.5, z, 4.4, 5.6, col('#b98652'), col('#7b4a2a'), 1.15); c.toss(T.pin, 8, x, y + 0.6, z, 4, 6, C_BUTTONS); c.puff(P.sawdust, 24, x, y + 0.5, z, 3.4, 3, 0.4); c.decals.add(D.RING, x, z, 2.6, c.dust, 0.5, { alpha: 0.7 });
}
export function web(c: Core, x: number, z: number, r: number, dur: number): void {
  const y = c.y(x, z); c.decals.add(D.WEB, x, z, r, col('#ffffff'), dur, { alpha: 0.95 }); c.puff({ ...P.lint, frames: [FL.WEB] }, 5, x, y + 1, z, 1.4, 1.4, 0.5, 2.2, col('#ffffff')); c.puff(P.fibre, 8, x, y + 1, z, 2, 1.6, 0.4, 1.2, col('#ffffff'));
}
/** coins or notes jump from a till and are collected in mid-air */
export function income(c: Core, x: number, z: number, value: number): void {
  const y = c.y(x, z) + 1.7, n = Math.min(12, 3 + Math.round(value / 6)); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; const id = c.debris.spawn({ ...T.coin, life: [0.95 + i * 0.05, 1.1 + i * 0.05] }, x, y, z, Math.cos(a) * rnd(0.7, 2.2), rnd(5, 7.6), Math.sin(a) * rnd(0.7, 2.2), col(BRASS), col(BRASS), 1.15, i * 0.05); c.debris.collect(id, x, y + 2.6, z); }
  c.puff(P.foil, 9, x, y, z, 1.4, 4, 0.2); c.puff(P.glint, 2, x, y + 1.6, z, 0.4, 0.4, 0.5, 1.1, null, null, 0.8); c.flash(x, y + 0.8, z, '#ffd98a', 4, 4.5, 0.4);
}
export function pickup(c: Core, kind: string, x: number, y: number, z: number): void {
  if (kind === 'heart') { c.puff(P.lint, 6, x, y, z, 1.4, 1.8, 0.2, 0.9, col('#d8453a'), col('#8f1d1a')); c.puff(P.fibre, 3, x, y, z, 1.4, 1.8, 0.2, 1, col('#fff1dd')); return; }
  if (kind === 'spark') { c.puff(P.cold, 8, x, y, z, 3.4, 2.6, 0.1); c.sprites.emit(P.glint, x, y, z, 0, 0.6, 0, 1.4, col('#d8ecff')); return; }
  const big = kind === 'bigcoin'; c.sprites.emit(P.glint, x + rnd(-0.15, 0.15), y + rnd(-0.1, 0.2), z, 0, 0.8, 0, big ? 1.7 : 0.95); c.puff(P.foil, big ? 10 : 2, x, y, z, 1.5, 1.8, 0.15, big ? 1.1 : 0.8); if (big) c.puff(P.finespark, 8, x, y, z, 3, 3, 0.1);
}

// ---------------------------------------------------------------- the Lamp, waves
export function lampHit(c: Core, lx: number, ly: number, lz: number, x: number, z: number, dmg: number): void {
  const k = Math.min(1.6, 0.6 + dmg * 0.08), g = c.y(lx, lz); c.flash(lx, ly, lz, '#ffb45a', 34 * k, 15, 0.55, 0.5); c.decals.add(D.RING, lx, lz, 6 * k, col('#ffb65c'), 0.7, { alpha: 0.9, p: 1.1 }); c.decals.add(D.POOL, lx, lz, 7 * k, col('#ff9a3c'), 0.5, { p: 0.7 }).y = g; c.puff(P.spark, 20 * k, lx, ly, lz, 5, 4.5, 0.3, 1.1); c.puff(P.halo, 1, lx, ly, lz, 0, 0, 0, 2.6 * k);
  c.puff(P.powder, 6 * k, lx, ly, lz, 2, 1.4, 0.6, 1.5, col('#f0dcae'), col('#a8823f')); c.puff(P.scale, 12 * k, lx, ly, lz, 2.8, 2, 0.5, 1.2, col('#f0d9a4'), col('#a8823f')); c.puff(P.finespark, 6, x, c.y(x, z) + 0.6, z, 4, 3, 0.1);
}
/** a horn is blown at the gate: the ground hums */
export function horn(c: Core, x: number, z: number, dx: number, dz: number, big: boolean): void {
  c.decals.add(D.RIPPLE, x + dx * 1.6, z + dz * 1.6, big ? 7 : 4.6, c.dust, 1.4, { alpha: 0.9, p: 0.12 }); const y = c.y(x + dx * 2, z + dz * 2); for (let i = 0; i < c.sprites.count(big ? 26 : 14); i++) { const s = rnd(-1.5, 1.5), v = rnd(1.5, big ? 6 : 4.4); c.sprites.emit(P.skirt, x + dx * rnd(0.6, 2) - dz * s, y + 0.2, z + dz * rnd(0.6, 2) + dx * s, dx * v, 0.3, dz * v, big ? 1.3 : 0.95, c.dust, null, Math.random() * 0.3); }
  c.puff(P.paper, 3, x + dx * 2, y + 0.4, z + dz * 2, 2, 2.4, 1);
}
export function waveClear(c: Core, lx: number, ly: number, lz: number, perfect: boolean): void {
  c.decals.add(D.RING, lx, lz, 9, col(BRASS), 1.2, { alpha: 0.75, p: 0.5 }); const scr = ['#f6ecd6', '#c8432f', '#e6b84a', '#2f6f8f', '#e9dcc0']; for (let i = 0; i < (perfect ? 34 : 20) * c.sprites.k; i++) { const a = Math.random() * 6.28, v = rnd(1.5, 5); c.sprites.emit(i % 3 ? P.paper : P.foil, lx, ly + 0.5, lz, Math.cos(a) * v, rnd(4, 8.5), Math.sin(a) * v, i % 3 ? 0.85 : 1.2, i % 3 ? col(scr[i % scr.length]) : null, null, Math.random() * 0.2, 1.3); } c.flash(lx, ly + 0.6, lz, '#ffd08a', 20, 13, 0.9);
}
export function bossEntrance(c: Core, x: number, z: number): void {
  const y = c.y(x, z); for (let i = 0; i < 3; i++) c.later(i * 0.42, () => { groundWave(c, x + rnd(-0.5, 0.5), z + rnd(-0.5, 0.5), 4.5 + i * 1.6, c.dust, 1.1); c.toss(T.pebble, 9, x, y + 0.1, z, 4, 6, c.dustDark, c.dust, 1.2); c.puff(P.lint, 7, x, y + 0.4, z, 3, 2.6, 1, 1.2); }); c.flash(x, y + 2, z, '#ffd9b0', 8, 10, 0.4);
  // dust sifts down from the cabinet shelf above
  for (let i = 0; i < 46 * c.sprites.k; i++) c.sprites.emit(i % 4 ? P.sawdust : P.lint, x + rnd(-11, 11), y + rnd(7, 11), z + rnd(-9, 9), 0, -0.6, 0, 0.9, c.dust, c.dustDark, Math.random() * 1.4, 1.7);
}

// ---------------------------------------------------------------- heroes
export function dash(c: Core, x: number, z: number, dir: number): void {
  const sx = Math.sin(dir), sz = Math.cos(dir), y = c.y(x, z); for (let i = 0; i < c.sprites.count(8); i++) { const s = rnd(-1, 1), v = rnd(1, 3.4); c.sprites.emit(P.dust, x - sx * 0.2, y + 0.12, z - sz * 0.2, -sx * v + sz * s * 1.1, rnd(0.3, 1.3), -sz * v - sx * s * 1.1, 0.8, c.dust, null, 0, 0.75); } c.toss(T.pebble, 2, x, y + 0.1, z, 1.6, 2.4, c.dustDark, c.dust, 0.7);
}
export function heroQ(c: Core, h: HeroId, x: number, z: number, dir: number, reach: number): void {
  const sx = Math.sin(dir), sz = Math.cos(dir), y = c.y(x, z);
  if (h === 'linnea') { c.puff(P.leaf, 9, x, y + 1.6, z, 1.6, 4.6, 0.3, 0.9, col('#8fa852'), col('#4f6a2c')); c.wheel(P.dust, 7, x, z, 0.4, 0.15, 2, 0.4, 0, 0.7, c.dust); for (let i = 0; i < 5; i++) c.sprites.emit(P.finespark, x, y + 1.7, z, sx * rnd(0, 3) + rnd(-0.8, 0.8), rnd(9, 14), sz * rnd(0, 3) + rnd(-0.8, 0.8), 1.2, null, null, i * 0.03, 1.4); }
  else if (h === 'tinn') { const L = reach; c.decals.add(D.LINE, x + sx * L / 2, z + sz * L / 2, 1.5, c.dust, 1.3, { rot: dir, hz: L / 2, alpha: 0.95 }); for (let i = 0; i < c.sprites.count(34); i++) { const t = Math.pow(Math.random(), 0.8), s = Math.random() < 0.5 ? -1 : 1, px = x + sx * L * t, pz = z + sz * L * t, v = rnd(1.6, 4.2) * (1.15 - t * 0.6); c.sprites.emit(P.skirt, px + sz * s * 0.2, c.y(px, pz) + 0.18, pz - sx * s * 0.2, sz * s * v + sx * 2, rnd(0.3, 1.4), -sx * s * v + sz * 2, 0.85, c.dust, null, t * 0.13, 0.85); } c.puff(P.flare, 2, x + sx * 0.9, y + 1.1, z + sz * 0.9, 0, 0, 0, 1.6); for (let i = 0; i < 16; i++) { const v = rnd(5, 15), s = rnd(-2.4, 2.4); c.sprites.emit(P.spark, x + sx, y + 1.1, z + sz, sx * v + sz * s, rnd(-0.5, 3), sz * v - sx * s, 1.1); } c.puff(P.smoke, 4, x + sx * 0.9, y + 1.1, z + sz * 0.9, 1.2, 0.5, 0.1, 0.8, col('#d9d2c6'), col('#8b8378')); c.flash(x + sx, y + 1.3, z + sz, '#ffd08a', 16, 9, 0.18); }
  else if (h === 'flint') { for (let i = 0; i < 24 * c.sprites.k; i++) { const v = rnd(1, 7), s = rnd(-3, 3); c.sprites.emit(P.spark, x, y + 0.15, z, -sx * v * 0.4 + sz * s, rnd(1.5, 6), -sz * v * 0.4 - sx * s, 1.15); } c.puff(P.sulphur, 4, x, y + 0.5, z, 1.4, 1.2, 0.3, 0.8); c.puff(P.flame, 9, x, y, z, 0.8, 1, 0.3, 1.5); c.flash(x, y + 1, z, '#ffb050', 22, 9, 0.3); }
  else { c.puff(P.fibre, 12, x, y + 1.3, z, 2.6, 2.6, 0.2, 1.2, col(THREAD)); c.puff(P.glint, 3, x, y + 1.4, z, 1.2, 1, 0.2, 0.9, col('#ffffff')); c.decals.add(D.QUILT, x, z, 3.2, col(THREAD), 0.7, { alpha: 0.7, color2: col('#f2e6d0') }); }
}
export function heroR(c: Core, h: HeroId, x: number, z: number, dir: number, r: number): void {
  const y = c.y(x, z);
  if (h === 'linnea') { c.decals.add(D.RIPPLE, x, z, 6.5, col('#dff0c0'), 1.5, { alpha: 0.9, p: 0.5 }); c.wheel(P.leaf, 26, x, z, 1.2, 0.2, 2.4, 4.6, 3.6, 1.05, col('#a9bd62'), col('#55702f')); c.wheel(P.firefly, 14, x, z, 1, 0.6, 1.6, 2.4, 2, 1.2, col('#e9ffb0'), col('#9fd860')); c.flash(x, y + 1.6, z, '#dcf0a0', 16, 11, 0.8); }
  else if (h === 'tinn') { groundWave(c, x, z, 5, c.dust, 1); c.decals.add(D.RING, x, z, 6.2, col('#d9dee4'), 0.9, { alpha: 0.9, p: 0.35 }); c.toss(T.brass, 6, x, y + 1, z, 3, 6, col(BRASS)); c.puff(P.foil, 18, x, y + 1.4, z, 3, 4, 0.3, 1.2); c.flash(x, y + 2, z, '#fff0d0', 10, 9, 0.5); }
  else if (h === 'flint') bonfire(c, x, z, r);
  else { c.decals.add(D.QUILT, x, z, 6, col('#c8432f'), 1.3, { alpha: 0.95, color2: col('#2f6f8f') }); const cs = ['#c8432f', '#2f6f8f', '#e6b84a', '#7d9a5a', '#e9c9c0', '#6b4a78']; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28, v = rnd(2.4, 4.6); c.debris.spawn(T.patch, x, y + 1.2, z, Math.cos(a) * v, rnd(4.5, 7), Math.sin(a) * v, col(cs[i % 6]), col('#fff4df')); } c.puff(P.fibre, 16, x, y + 1.4, z, 3, 3.4, 0.3, 1.3, col('#fff4df')); c.flash(x, y + 1.8, z, '#ffd9c0', 10, 9, 0.6); }
}
/** a square of quilt settles over someone who is being mended */
export function mend(c: Core, x: number, y: number, z: number, big: boolean): void {
  const cs = ['#c8432f', '#2f6f8f', '#e6b84a', '#7d9a5a']; for (let i = 0; i < (big ? 6 : 4); i++) { const a = i / (big ? 6 : 4) * 6.28 + 0.4; c.debris.spawn(T.patch, x + Math.cos(a) * 0.7, y + 2.3 + i * 0.12, z + Math.sin(a) * 0.7, Math.cos(a) * 0.5, 0.4, Math.sin(a) * 0.5, col(cs[i % 4]), col('#fff4df'), 0.85, i * 0.06); } c.wheel(P.fibre, 6, x, z, 0.6, 1.4, 0.4, 1.2, 1.4, 1, col('#fff4df')); c.wheel(P.glint, 3, x, z, 0.5, 1, 0.1, 1.4, 0.8, 0.8, col('#ffe6d0'), null, 0.3);
}
export function heroHit(c: Core, h: HeroId | undefined, x: number, z: number, dmg: number): void {
  const y = c.y(x, z) + 0.9, k = Math.min(2, 0.7 + dmg * 0.05); const a = h === 'tinn' ? '#c8ccd2' : h === 'naal' ? '#d9c4a0' : '#e2ba80'; if (h === 'naal') c.puff(P.lint, 4 * k, x, y, z, 2, 2, 0.1, 0.9, col('#efe2cc'), col(THREAD)); else c.toss(T.sliver, 3 * k, x, y, z, 2.4, 3.2, col(a), col('#b0322a')); c.puff(P.dust, 1.5, x, y, z, 1, 0.8, 0.1, 0.6, col('#e6d3b4'), null, 0, 0.6); c.puff(P.finespark, 3 * k, x, y, z, 3.4, 2.4, 0.05);
}
export function heroDown(c: Core, x: number, z: number): void {
  const y = c.y(x, z); c.wheel(P.skirt, 13, x, z, 0.4, 0.15, 3, 0.4, 0, 0.95, c.dust); c.puff(P.lint, 8, x, y + 0.8, z, 1.8, 2, 0.3); c.toss(T.sliver, 6, x, y + 0.8, z, 2, 3.4, col('#e2ba80'), col('#a87842')); for (let i = 0; i < 7; i++) c.sprites.emit(P.wisp, x, y + 0.9, z, rnd(-0.12, 0.12), rnd(0.7, 1.1), rnd(-0.12, 0.12), 1.5, col('#e4e0da'), col('#8d8781'), 0.15 + i * 0.13, 1.5); // a snuffed candle
}
export function heroRevive(c: Core, x: number, z: number): void {
  const y = c.y(x, z); c.decals.add(D.RING, x, z, 3, col('#ffd08a'), 0.8, { alpha: 0.95, p: 0.8 }); c.wheel(P.foil, 16, x, z, 0.8, 0.1, 0.2, 4.4, 2.4, 1.1); c.wheel(P.firefly, 9, x, z, 0.6, 0.2, 0.3, 2.6, 1.2, 1.2); c.puff(P.halo, 1, x, y + 1, z, 0, 0, 0, 1.6); c.flash(x, y + 1.4, z, '#ffcf8a', 14, 8, 0.7);
}
export function charm(c: Core, x: number, z: number, rarity: number): void {
  const y = c.y(x, z), cc = rarity > 1 ? '#c8432f' : rarity ? BRASS : '#f6ecd6'; c.wheel(rarity ? P.foil : P.paper, 12 + rarity * 8, x, z, 0.9, 0.3, 0.1, 3, 3, 0.95, col(cc)); c.wheel(P.glint, 4 + rarity * 2, x, z, 0.6, 1.2, 0.2, 1, 0.9, 0.9, null, null, 0.3); c.flash(x, y + 1.6, z, '#ffe2b0', 6 + rarity * 4, 6, 0.6);
}
export function charmFx(c: Core, id: string, x: number, z: number, r: number): void {
  const y = c.y(x, z), R = Math.max(1, r);
  if (/match|sulphur|pennies/.test(id)) { if (R > 3) bonfire(c, x, z, R); else { c.puff(P.spark, 10, x, y + 0.6, z, 4, 4, 0.1); c.puff(P.flame, 4, x, y + 0.2, z, 0.6, 1, 0.2, 1); } }
  else if (/snow|cold/.test(id)) { c.decals.add(D.FROSTRING, x, z, Math.max(1.2, R), col('#cfe6fa'), 1.1, { alpha: 0.8 }); c.puff(P.rime, 9, x, y + 0.6, z, 2, 2, 0.3); c.toss(T.ice, 4, x, y + 0.5, z, 2, 3.4, col('#d8efff'), col('#fff'), 0.8); }
  else if (/button|bead/.test(id)) { c.wheel(P.skirt, 6, x, z, 0.3, 0.2, R * 2.2, 0.4, 0, 0.6, c.dust, null, 0, 0.7); c.toss(T.button, 3, x, y + 0.4, z, 2.6, 4, C_BUTTONS); c.puff(P.finespark, 6, x, y + 0.5, z, 5, 3, 0.1); }
  else if (/sock|spark/.test(id)) { c.puff(P.cold, 12, x, y + 0.8, z, 5, 3, 0.1); c.flash(x, y + 1, z, '#9cc4ff', 8, 6, 0.15); }
  else if (/lavender/.test(id)) c.wheel(P.lavender, 8, x, z, 0.5, 0.3, 1.6, 0.4, 0, 1);
  else if (/thorn/.test(id)) c.toss(T.sliver, 7, x, y + 0.8, z, 4, 2.4, col('#8a5a33'), col('#caa06a'), 1.2);
  else if (/key|clock|baton|curtain|encore|echo/.test(id)) { c.decals.add(D.STAVES, x, z, Math.max(2.5, R), col(BRASS), 1.1, { alpha: 0.8 }); c.wheel(P.foil, 10, x, z, 0.8, 0.8, 1, 2.6, 2); }
  else { c.decals.add(D.RING, x, z, Math.max(1.4, R), col(BRASS), 0.6, { alpha: 0.7, p: 0.4 }); c.puff(P.foil, 8, x, y + 1, z, 2, 2.6, 0.2); }
}
export function wards(c: Core, tower: TowerId): boolean { void c; return tower === 'globe' || tower === 'lavender'; }
export const settings = vfxSettings;
