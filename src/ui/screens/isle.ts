/** An island as it hangs in the sky: on the map, in the room, in an invitation, on the tags of the day and the week. Its painted picture, or a drawing of the same outline until that one is there. */
import type { LevelId } from '@/sim/types';
import { h } from '../dom';
import { hasIsle, isleReady, isleUrl, levelColours, levelEmblem } from '../levels-info';

/** rock, its lit side, the rim of earth, the green of the island, and its lighter half; the emblem stands on top */
const drawn = (id: LevelId): string => {
  const [a, b] = levelColours(id);
  return `<svg class="drawn" viewBox="0 0 256 224" aria-hidden="true"><g stroke="#0c1330" stroke-width="5" stroke-linejoin="round"><path fill="#4b4184" d="M20 116 236 114 214 146 196 150 184 178 164 172 150 206 136 222 118 192 102 198 88 164 62 168 46 138 28 136Z"/><path fill="#6f63ad" stroke="none" d="M30 122 120 120 108 150 118 186 104 192 90 158 64 162 50 134 32 132Z"/><path fill="#8d82c8" stroke="none" d="M150 124 200 122 190 142 168 146 158 168 150 150Z"/><path fill="${b}" d="M8 104C14 92 242 90 248 102L240 122 206 128 184 122 160 132 128 124 96 132 66 124 44 130 16 122Z"/><path fill="${a}" d="M8 104C2 84 66 74 128 74S254 82 248 102C236 114 190 112 128 114S18 116 8 104Z"/><path fill="#fff" fill-opacity=".3" stroke="none" d="M18 98C24 86 76 80 122 80 84 86 48 90 34 102 26 104 18 104 18 98Z"/></g></svg>${levelEmblem(id, 'em')}`;
};
/** `k` for whoever wants to find it again */
export function islePic(id: LevelId, cls = ''): HTMLElement {
  const e = h('span.islepic', { class: cls, 'aria-hidden': 'true' }), img = (): HTMLElement => h('img', { src: isleUrl(id), alt: '', draggable: 'false' });
  if (isleReady(id)) e.append(img()); else { e.insertAdjacentHTML('beforeend', drawn(id)); void hasIsle(id).then((ok) => { if (ok) { const i = img(); i.className = 'come'; e.replaceChildren(i); } }); }
  return e;
}

// ---------- the sky behind the map ----------
const n = (v: number): string => String(Math.round(v * 10) / 10);
/** A bank of cloud on a viewBox 1200 wide that can be laid end to end: heaps of round heads, lit from the upper left. */
function bank(y: number, r0: number, k: number, top: string, shade: string, seed: number, h0: number): string {
  let d = '', inner = ''; const m = Math.round(1200 / (r0 * 1.1)), w = 1200 / m;
  for (let i = 0; i < m; i++) { const q = Math.abs(Math.sin((i + 1) * 12.9898 * seed) * 43758.5453) % 1, r = r0 * (0.62 + q * k); for (const x of [w * (i + 0.5), ...(i < 2 ? [w * (i + 0.5) + 1200] : i > m - 3 ? [w * (i + 0.5) - 1200] : [])]) { d += `M${n(x - r)} ${y}a${n(r)} ${n(r)} 0 0 1 ${n(r * 2)} 0Z`; inner += `M${n(x - r * 0.72)} ${y}a${n(r * 0.86)} ${n(r * 0.8)} 0 0 1 ${n(r * 1.72)} ${n(r * 0.1)}V${y}Z`; } }   // what reaches over the edge comes in again on the other side
  return `<svg viewBox="0 0 1200 ${h0}" preserveAspectRatio="none" aria-hidden="true"><path fill="${top}" d="${d}M-20 ${y - 1}H1220V${h0}H-20Z"/><path fill="${shade}" d="${inner}M-20 ${y - 1}H1220V${h0}H-20Z"/></svg>`;
}
const drift = (c: string, svg: string): string => `<div class="mdrift ${c}">${svg}${svg}</div>`;
/** Three flat bands in the blues of the chosen island (--s0, --s1, --s2), a light where they meet, small islands far away that nobody has been to, and three banks of cloud, each at its own pace. */
export const MAP_SKY = `<svg class="mbands" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect class="s0" width="1600" height="900"/><path class="s1" d="M0 330 210 300 420 318 700 236 980 262 1290 168 1600 196V900H0Z"/><path class="s2" d="M0 610 260 566 520 592 820 520 1120 548 1600 452V900H0Z"/><g class="mlight"><circle cx="1010" cy="470" r="330"/><circle cx="1010" cy="470" r="235"/><circle cx="1010" cy="470" r="150"/></g>
<g class="mhigh"><path d="M60 150 330 120 480 128 300 146Z"/><path d="M520 74 850 40 1010 52 760 80Z"/><path d="M220 232 420 214 530 222 380 238Z"/></g><path class="mstars" d="${Array.from({ length: 46 }, (_, i) => { const x = (i * 377 + 91) % 1600, y = ((i * 211 + 37) % 300) * (0.4 + ((i * 7) % 10) / 16), r = i % 7 ? 1.7 : 3.4; return `M${x} ${n(y - r)}l${r} ${r}-${r} ${r}-${r}-${r}Z`; }).join('')}"/>
<g class="mfar">${[[250, 470, 0.5], [560, 420, 0.34], [884, 452, 0.42], [1180, 404, 0.3], [1420, 470, 0.55]].map(([x, y, s]) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-70 0-52-10-40-34-26-12-8-16 4-52 18-14 40-18 52-6 74 0 54 20 34 24 22 52 8 30-4 74-18 34-36 28-48 14Z"/>`).join('')}</g></svg>
${drift('far', bank(70, 46, 0.5, 'var(--c-far)', 'var(--c-far2)', 1, 120))}${drift('mid', bank(110, 84, 0.55, 'var(--c-mid)', 'var(--c-mid2)', 2.3, 190))}${drift('near', bank(150, 128, 0.5, 'var(--c-near)', 'var(--c-near2)', 3.7, 250))}`;
/** the sky as a page wears it; `sky`: the three colours, high, middle, low */
export const skyBehind = (sky: readonly string[], cls = ''): HTMLElement => h('div.msky', { class: cls, html: MAP_SKY, 'aria-hidden': 'true', style: { '--s0': sky[0], '--s1': sky[1], '--s2': sky[2], '--t0': (performance.now() / 1000).toFixed(1) } });
/** … in the evening, and by night */ export const DUSK = ['#22327f', '#5c56b4', '#e79ab4'] as const, NIGHT = ['#140f3c', '#2b2268', '#5a4aa0'] as const;
/** what hides an island nobody has opened yet */
export const LID = `<svg viewBox="0 0 220 110" aria-hidden="true"><path class="c1" d="M18 92a26 26 0 0 1 8-50 30 30 0 0 1 36-18 40 40 0 0 1 70-4 34 34 0 0 1 46 22 26 26 0 0 1 20 50Z"/><path class="c2" d="M30 92a20 20 0 0 1 10-34c8-16 28-16 36-4 10-22 42-22 52-2 12-10 34-4 36 12 20-2 30 14 26 28Z"/></svg>`;
