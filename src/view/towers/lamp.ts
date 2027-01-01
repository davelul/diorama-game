/**
 * The Hearth as the game sees it. The star itself is view/hearth; each island builds its own (`new Hearth(…)` in art.ts) and this finds it, tells it about improvements, the flare and the end of the run, and draws the coins poured in.
 * An island that has not built one yet is lent a bare star: in front of its old lamp as the play camera sees it (or at SPOTS[…].lent), so that no roof or wall can hide it. The edge of its light on the ground: view/plots/rings.ts.
 */
import * as THREE from 'three';
import type { ViewCtx } from '../types';
import { Hearth, SPOTS, Crystals } from '../hearth';
import { cradle } from '../hearth/cradle';
import type { Design } from './rig';
import { Q, type TowerFx } from './fx';

/** the gold that improvements add, for whoever warms up shaders or wants to show it */
export function lampDesign(_v: number): Design { return cradle('none', 3, new Crystals()); }

const _b = new THREE.Vector3(), _l = new THREE.Vector3(), SUN = new THREE.Color('#ffd45a');
export class LampView {
  private hearth: Hearth | null = null; private lent = false; private glow = 0; private k = 0; private first = true; private over = false;
  constructor(private parent: THREE.Group) {}
  update(c: ViewCtx, fx: TowerFx): void {
    const L = c.state.lamp, l = c.def.lamp, dt = c.dt; if (!L || !l) return;
    if (!this.hearth) { this.hearth = Hearth.near(l, 8); const q = SPOTS[c.def.id]; if (!this.hearth && q) { this.lent = true; const yaw = ((c.def.camera.yaw ?? 0) * Math.PI) / 180, k = 3.2; this.hearth = Hearth.for(c.engine, c.def, undefined, { at: q.lent ?? [l.x + Math.sin(yaw) * k * 0.67, l.y + k * 0.74, l.z + Math.cos(yaw) * k * 0.67], cradle: 'none', size: q.size, light: 0.5 }); this.parent.add(this.hearth.group); } }
    const h = this.hearth, s = h?.size ?? 1, at = h?.heart ?? _l.set(l.x, l.y, l.z); h?.improve(L.level, L.level < 3 || !!L.spare, this.first); this.first = false;
    const near = c.localSlots.some((s) => c.state.heroes[s]?.nearLamp); this.glow += ((near && L.cost > 0 ? 1 : 0) - this.glow) * (1 - Math.exp(-9 * dt)); if (h) h.near = this.glow;
    if (c.state.phase === 'victory' && !this.over) { this.over = true; h?.triumph(); }
    if (h && this.lent) { h.health(c.state.lampHp / Math.max(1, c.state.lampMaxHp), c.now - c.state.lampHitT); h.update(dt); }
    // coins poured in: a band of gold closes round the sun. It is there only once the first coin has gone in, and outside the disc: an empty one would lie like a grey ring on the brightest thing in the picture
    const k = L.cost > 0 ? Math.min(1, L.poured / L.cost) : 0; this.k = k < this.k - 0.02 ? k : this.k + (k - this.k) * (1 - Math.exp(-18 * dt)); const show = Math.max(this.glow, 0.5) * Math.min(1, this.k * 30);
    if (show > 0.02 && L.cost > 0) { _b.copy(c.engine.camera.position).sub(at).normalize().multiplyScalar(2.2 * s).add(at); fx.sprite(Q.GAUGE, _b, 2.1 * s * (0.85 + 0.15 * show), SUN, show * 1.2, this.k, 0, 0.6); }
  }
  lampup(): void { /* the star notices by itself: improve() */ }
  flared(): void { this.hearth?.flare(); }
  dispose(): void { if (this.lent) this.hearth?.dispose(); else this.hearth?.improve(0, true, true); this.hearth = null; }
}
