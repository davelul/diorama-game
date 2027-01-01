/**
 * The moon of this island. It is small, it is real, and it lives here: a ball of pale gold that sleeps behind the hill, tied to a post with a red rope so that it does not drift off in its dreams.
 * By day it is white and thin. When somebody lights the big lantern it leans in over the garden. Its twin in the pond is worked out from where you stand and how the water lies.
 */
import * as THREE from 'three';
import type { Water } from '@/render/water';
import { clamp01, lerp, smooth } from '@/core/math';
import { Geo, ball, mat, ring, tube, type V3 } from '@/kit';
import { leaf } from '../aurora/beasts';
import { Light, Lit, asLight, light, lit } from './glow';

/** where it sleeps, where it leans to during the wonder, the top of the post; `twin` = where the pond believes it hangs: high enough to be found in the water by somebody who looks down */
export const MOON = { r: 5, home: new THREE.Vector3(-13, 15, -34), near: new THREE.Vector3(-12.4, 13, -30), post: new THREE.Vector3(-14.7, 3.1, -23.9), twin: new THREE.Vector3(-13, 22, -13.5), twinR: 4.4 };
/** 0 by day … 1 at night */
export const moonRise = (day: number): number => smooth(0.30, 0.46, day) * (1 - smooth(0.93, 0.99, day));

export class Moon {
  readonly group = new THREE.Group(); private body = new THREE.Group(); private ball: THREE.Mesh; private rope: THREE.Mesh; private pool: THREE.Mesh; readonly pos = new THREE.Vector3(); private uLit = { value: 0 }; private uNear = { value: 0 }; private u = { uMoon: { value: new THREE.Vector4() }, uGain: { value: 0 } }; private bin: { dispose(): void }[] = [];
  constructor(water: Water, bridge: { x: number; z: number; len: number; y: number; rise: number }) {
    this.group.name = 'moon'; const keep = <T extends { dispose(): void }>(o: T): T => { this.bin.push(o); return o; };
    this.ball = new THREE.Mesh(keep(new THREE.SphereGeometry(1, 56, 36)), keep(lit(Lit.Moon, { uMoonLit: this.uLit, uNear: this.uNear }))); this.ball.scale.setScalar(MOON.r); this.ball.name = 'moonball';
    // a red rope about its middle, white paper in the knots, and the long end down to the post
    const red = keep(mat('rope', { color: '#d8342c' }) as THREE.Material), white = keep(mat('paper', { color: '#fffaf0' }) as THREE.Material), belt = new Geo(), paper = new Geo(), LOW = -0.42 * MOON.r, R = MOON.r * 0.908 + 0.10; // below the chin, so that it can sleep with its face free
    for (const o of [-0.17, 0.17]) belt.merge(ring(R + o * 0.45, 0.17, 64, 7).move(0, LOW + o, 0)); for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.44, c = Math.cos(a), s = Math.sin(a), at = (x: number, y: number, o: number): V3 => { const r = R + o + Math.min(0, y) * 0.35; return [s * r + c * x, LOW + y, c * r - s * x]; }; belt.merge(ball(0.33, 9).move(...at(0, 0, 0.12))); for (const k of [-1, 1]) belt.merge(tube([at(0, -0.1, 0.2), at(k * 0.14, -0.7, 0.34), at(k * 0.18, -1.15, 0.30)], (t) => lerp(0.06, 0.12, t), { around: 6, seg: 6 })); if (i % 2 === 0) continue; for (const k of [-1, 1]) { const q = (u: number, v: number): V3 => at(k * (0.42 + u), -0.25 - v, 0.26 + v * 0.05); paper.merge(leaf([q(0, 0), q(0.34, 0), q(0.34, 0.42), q(0.56, 0.42), q(0.56, 0.86), q(0.78, 0.86), q(0.66, 1.42), q(0.42, 1.06), q(0.28, 1.06), q(0.28, 0.62), q(0.02, 0.62)], 0.05)); } }
    const B = new THREE.Mesh(keep(belt.toBuffer()), red), P = new THREE.Mesh(keep(paper.toBuffer()), white); for (const o of [B, P]) { o.rotation.set(0.10, 0, -0.16); o.castShadow = false; o.receiveShadow = false; } this.body.add(this.ball, B, P);
    this.rope = new THREE.Mesh(keep(tube([[0, 0, 0], [0, 0.5, 0], [0, 1, 0]], 0.11, { around: 8 }).toBuffer()), red); this.rope.castShadow = false; for (const o of [this.body, this.rope]) o.userData.noFit = o.userData.noContact = true;
    // the reflection
    const top = water.group.children[0] as THREE.Mesh, W = water.uniforms; this.pool = asLight(new THREE.Mesh(top.geometry, keep(light(Light.Pool, { ...this.u, tRipA: W.tRipA, tRipB: W.tRipB, tFoamF: W.tFoamF, uTile: W.uTile, uRip: W.uRip, uBr: { value: new THREE.Vector4(bridge.x, bridge.z, bridge.len / 2, bridge.rise) }, uBy: { value: bridge.y } }))), 'moonpool', -5); this.pool.position.copy(top.position); this.group.add(this.body, this.rope, this.pool); this.update(0, 0);
  }
  private warm = 3; private a = new THREE.Vector3(); private q = new THREE.Vector3(0, 1, 0);
  /** lean = 0..1: how far it has come over the garden */
  update(day: number, t: number, lean = 0): void {
    const k = moonRise(day), e = smooth(0, 1, lean); this.pos.lerpVectors(MOON.home, MOON.near, e); this.pos.y += 0.35 * Math.sin(t * 0.37); this.pos.x += 0.25 * Math.sin(t * 0.23 + 1); this.body.position.copy(this.pos); this.body.rotation.set(0.10 * e, 0.06 * Math.sin(t * 0.3), 0.035 * Math.sin(t * 0.37 + 0.8));
    this.a.copy(this.pos); this.a.y -= MOON.r * 0.94; this.a.z += MOON.r * 0.30; this.a.sub(MOON.post); const L = this.a.length(); this.rope.position.copy(MOON.post); this.rope.quaternion.setFromUnitVectors(this.q, this.a.multiplyScalar(1 / L)); this.rope.scale.set(1, L, 1);
    this.uLit.value = clamp01(k * 1.25); this.uNear.value = e; this.u.uMoon.value.set(MOON.twin.x + 1.2 * e, MOON.twin.y - 2 * e + 0.12 * Math.sin(t * 0.4), MOON.twin.z + 2.5 * e, MOON.twinR * (1 + 0.25 * e)); this.u.uGain.value = smooth(0.6, 1, k) * (1 + 0.35 * e); this.pool.visible = k > 0.55 || this.warm-- > 0;
  }
  dispose(): void { for (const o of this.bin) o.dispose(); }
}
