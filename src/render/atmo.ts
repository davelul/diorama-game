/** Atmosphere state: parses AtmoKeys once, interpolates them every frame without allocating. */
import * as THREE from 'three';
import type { AtmoKey } from '@/levels/types';
import { DEG, lerp, lerpAngle } from '@/core/math';

export interface AirState {
  sunDir: THREE.Vector3; sunColor: THREE.Color; sunI: number; /** strength of the key light without the dip while sun hands over to moon */ sunFull: number; /** 1 normally, 0 at the moment the lamps change places */ dip: number;
  skyTop: THREE.Color; skyMid: THREE.Color; skyLow: THREE.Color; skyI: number; bounce: THREE.Color;
  fogColor: THREE.Color; fogDensity: number; fogY: number; fogH: number; fogG: number; rays: number; fogNoise: number;
  exposure: number; sat: number; contrast: number; tint: THREE.Color; lift: THREE.Color; vignette: number; bloom: number;
  night: number; clouds: number; aurora: number; backTop: THREE.Color; backLow: THREE.Color;
}
interface Key extends AirState { t: number; az: number; el: number }
const C = (s: string): THREE.Color => new THREE.Color(s);
const parse = (k: AtmoKey): Key => ({
  t: k.t, az: k.sunAz * DEG, el: k.sunEl * DEG, sunDir: new THREE.Vector3(), sunColor: C(k.sunColor), sunI: k.sunI, sunFull: k.sunI, dip: 1, skyTop: C(k.skyTop), skyMid: C(k.skyMid), skyLow: C(k.skyLow), skyI: k.skyI, bounce: C(k.bounce),
  fogColor: C(k.fog.color), fogDensity: k.fog.density, fogY: k.fog.y, fogH: Math.max(0.2, k.fog.h), fogG: k.fog.g ?? 0.6, rays: k.fog.rays ?? 1, fogNoise: k.fog.noise ?? 0.5,
  exposure: k.exposure, sat: k.grade?.sat ?? 1, contrast: k.grade?.contrast ?? 1, tint: C(k.grade?.tint ?? '#ffffff'), lift: C(k.grade?.lift ?? '#000000'), vignette: k.grade?.vignette ?? 0.35, bloom: k.grade?.bloom ?? 1,
  night: k.night, clouds: k.clouds ?? 0, aurora: k.aurora ?? 0, backTop: C(k.back.top), backLow: C(k.back.low),
});
const NUM = ['sunI', 'skyI', 'fogDensity', 'fogY', 'fogH', 'fogG', 'rays', 'fogNoise', 'exposure', 'sat', 'contrast', 'vignette', 'bloom', 'night', 'clouds', 'aurora'] as const;
const COL = ['sunColor', 'skyTop', 'skyMid', 'skyLow', 'bounce', 'fogColor', 'tint', 'lift', 'backTop', 'backLow'] as const;

export class Atmosphere {
  keys: Key[] = [];
  readonly air: AirState;
  constructor(keys: AtmoKey[]) { this.keys = keys.map(parse); this.air = { ...parse(keys[0]) }; for (const c of COL) this.air[c] = this.air[c].clone(); }
  set(keys: AtmoKey[]): void { this.keys = [...keys].sort((a, b) => a.t - b.t).map(parse); }
  at(day: number): AirState {
    const k = this.keys, o = this.air; let i = 0; while (i < k.length - 2 && k[i + 1].t <= day) i++;
    const a = k[i], b = k[Math.min(i + 1, k.length - 1)], f = b.t > a.t ? Math.min(1, Math.max(0, (day - a.t) / (b.t - a.t))) : 0;
    for (const n of NUM) o[n] = lerp(a[n], b[n], f);
    for (const c of COL) o[c].lerpColors(a[c], b[c], f);
    // Sun → moon (or moon → sun) is a change of lamp, not a sweep across the sky: fade the old one down, swing while it is dark, bring the new one up.
    o.sunFull = o.sunI; o.dip = 1;
    let az = lerpAngle(a.az, b.az, f), el = lerp(a.el, b.el, f);
    const turn = Math.abs(lerpAngle(a.az, b.az, 1) - a.az);
    if (turn > 75 * DEG && Math.abs(a.night - b.night) > 0.35) {
      const first = f < 0.5, e = first ? f * 2 : (f - 0.5) * 2, dip = first ? 1 - smooth(0.35, 1, e) : smooth(0, 0.65, e);
      // the outgoing lamp keeps drifting toward the horizon while it fades
      az = first ? a.az : b.az; el = first ? lerp(a.el, Math.min(a.el, 6 * DEG), e) : lerp(Math.max(b.el * 0.55, 14 * DEG), b.el, e);
      o.sunColor.copy(first ? a.sunColor : b.sunColor); o.sunI = (first ? a.sunI : b.sunI) * dip; o.dip = dip;
    }
    el = Math.max(el, 3 * DEG);
    o.sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    return o;
  }
}
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
