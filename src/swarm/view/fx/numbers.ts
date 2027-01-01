/** Numbers over the crowd: what falls close together within half a second is one sum. Never more than about forty, larger the more they stand out from what is usual right now. */
import type * as THREE from 'three';
import { col, rnd, vfxSettings } from '@/view/fx/common';
import type { Texts } from '@/view/fx/text';
import type { HurtSrc } from '../../types';

type Entry = ReturnType<Texts['add']>;
interface Sum { e: Entry; key: number; x: number; z: number; v: number; age: number; crit: boolean; shown: number }
const INK: Partial<Record<string, string>> = { longbow: '#f4ffe0', opener: '#ffe9b0', quill: '#cdbcff', matches: '#ffe07a', needle: '#ffe9a8', musket: '#dff2ff', mortar: '#fff0b8', globe: '#a6dcff', lens: '#ffe46a', leyden: '#8fc0ff', censer: '#b4f0b4', musicbox: '#d4c8ff', pins: '#d4f0b0', lantern: '#ffce7a', cuckoo: '#fff0b8', planes: '#e6f1ff', buttons: '#ffd45a', burn: '#ffe07a', poison: '#b4f0b4', iron: '#e6ecf8', sledge: '#bfe4ff', glo: '#ffd98a', icespear: '#c8ecff', ravenknives: '#d8ccff', cast: '#fff3d0', react: '#ffffff', ult: '#fff3d0', arena: '#fff3d0' };
const CRIT = col('#ffc21e'), HURT = col('#ff5a3c'), HEAL = col('#8fe89a'), PLAIN = 26, CRITS = 12;

export class Numbers {
  private l: Sum[] = []; private pool: Sum[] = []; private seq = 1; /** what a blow usually does right now */ private usual = 0; private hurtE: Sum | null = null;
  constructor(private texts: Texts) {}
  /** a blow on a pest */
  hit(x: number, y: number, z: number, dmg: number, crit: boolean, src: HurtSrc, quiet = 1): void {
    const mode = vfxSettings.damageNumbers; if (mode === 'off' || (mode === 'crits' && !crit) || dmg < 0.5) return; this.usual = this.usual ? this.usual * 0.985 + dmg * 0.015 : dmg;
    let n = 0; for (const s of this.l) { if (s.crit !== crit) continue; n++; const R = crit ? 4 : 5.5; if (s.age < (crit ? 0.4 : 0.55) && (s.x - x) * (s.x - x) + (s.z - z) * (s.z - z) < R) { s.v += dmg; s.e.t = Math.min(s.e.t, 0.1); s.e.size = this.size(s.v, crit) * quiet; if (crit && s.e.pop > 0.15) s.e.pop = 0; return; } }
    if (n >= (crit ? CRITS : PLAIN)) return;
    const s = this.pool.pop() ?? ({} as Sum); s.e = this.texts.add(String(Math.round(dmg)), x + rnd(-0.3, 0.3), y, z, crit ? CRIT : col(INK[src] ?? '#fff3d0'), this.size(dmg, crit) * quiet, crit ? 0.85 : 0.62, 1, crit ? 3 : 0); s.key = -(this.seq++); s.e.key = s.key; s.e.crit = crit; s.x = x; s.z = z; s.v = dmg; s.shown = Math.round(dmg); s.age = 0; s.crit = crit; this.l.push(s);
  }
  private size(v: number, crit: boolean): number { const k = Math.log2(Math.max(0.25, v / Math.max(1, this.usual))); return crit ? Math.min(1.3, Math.max(0.6, 0.78 + 0.1 * k)) : Math.min(0.86, Math.max(0.44, 0.52 + 0.075 * k)); }
  /** what a figure loses or gets back; always shown for the own one */
  hero(x: number, y: number, z: number, v: number): void {
    if (vfxSettings.damageNumbers === 'off' || Math.abs(v) < 0.5) return; const s = this.hurtE; if (s && s.e.key === s.key && s.age < 0.45 && s.v < 0 === v < 0) { s.v += v; s.e.s = (s.v < 0 ? '−' : '+') + Math.abs(Math.round(s.v)); s.e.t = Math.min(s.e.t, 0.1); s.e.x = x; s.e.z = z; return; }
    const c: THREE.Color = v < 0 ? HURT : HEAL, e = this.texts.add((v < 0 ? '−' : '+') + Math.abs(Math.round(v)), x, y, z, c, v < 0 ? 0.95 : 0.68, 0.9, 1, 4), key = -(this.seq++); e.key = key; this.hurtE = { e, key, x, z, v, age: 0, crit: false, shown: 0 };
  }
  update(dt: number): void {
    if (this.hurtE) this.hurtE.age += dt; let w = 0; for (const s of this.l) { s.age += dt; if (s.e.key !== s.key || s.e.t >= s.e.life) { this.pool.push(s); continue; } this.l[w++] = s; const r = Math.round(s.v); if (r !== s.shown) { s.shown = r; s.e.s = r < 10000 ? String(r) : Math.round(r / 1000) + 'k'; } } this.l.length = w;
  }
  get alive(): number { return this.l.length; }
}
