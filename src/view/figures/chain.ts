/**
 * Things that swing: braids, scarves, capes, coat tails, plumes, the tips of hair. A chain is a row of bones; each link's tip is a weight on a damped spring.
 * The spring is solved exactly over the frame (closed form, targets moving in a straight line), so 60, 120 and 165 Hz give the same motion.
 */
import * as THREE from 'three';
import type { BoneDef, FrameDelta, Rig } from './rig';
import type { P3 } from './shape';

export interface ChainDef {
  name: string; parent: string;
  /** joints at rest, figure space; n points make n − 1 links called name0, name1 … */
  pts: P3[];
  /** swings per second and how quickly they die (0 = never, 1 = no swing at all) */
  hz: number; damp?: number;
  /** seconds the tip trails behind when the figure moves or the wind blows (air resistance) */
  lag?: number;
  /** how far a link may leave its rest direction, radians */
  max?: number;
  /** per link: how much softer than the one before (default 0.92) */
  soft?: number;
  /** a wave that runs down cloth in moving air: size as a share of the link */
  wave?: number;
  /** falls toward the ground: 0 keeps its drawn shape, 1 hangs like a rope */
  hang?: number;
}
export interface Ball { bone: string; at: P3; r: number }

/** the bones a list of chains needs */
export const chainBones = (cs: readonly ChainDef[]): BoneDef[] => cs.flatMap((c) => c.pts.slice(0, -1).map((p, i) => ({ name: c.name + i, parent: i ? c.name + (i - 1) : c.parent, at: [p[0], p[1], p[2]] as [number, number, number] })));

const base = new THREE.Vector3(), rest = new THREE.Vector3(), tgt = new THREE.Vector3(), u = new THREE.Vector3(), d = new THREE.Vector3(), t = new THREE.Vector3(), side = new THREE.Vector3(), q = new THREE.Quaternion();

export class Chain {
  private first: number; private n: number; private dir: THREE.Vector3[] = []; private len: number[] = []; private tip: THREE.Vector3[] = []; private vel: THREE.Vector3[] = []; private old: THREE.Vector3[] = []; private live = false; private clock: number;
  /** 0..1 multiplies the stiffness for a moment (held poses keep the hair up) */ calm = 1;
  constructor(rig: Rig, readonly c: ChainDef, private balls: readonly { b: number; at: THREE.Vector3; r: number }[] = []) {
    this.first = rig.index(c.name + '0'); this.n = c.pts.length - 1; this.clock = c.name.length * 1.7 + c.pts[0][0] * 9;
    for (let i = 0; i < this.n; i++) { const a = c.pts[i], b = c.pts[i + 1], v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); this.len.push(v.length()); this.dir.push(v.normalize()); this.tip.push(new THREE.Vector3()); this.vel.push(new THREE.Vector3()); this.old.push(new THREE.Vector3()); }
  }
  /** down, wind (velocity of the air): figure space */
  update(rig: Rig, dt: number, frame: FrameDelta, down: THREE.Vector3, wind: THREE.Vector3, speed: number): void {
    const c = this.c, z = Math.min(0.98, c.damp ?? 0.35), lag = c.lag ?? 0.03, soft = c.soft ?? 0.92, hang = c.hang ?? 0; this.clock += dt * (1 + 0.5 * Math.min(1.5, speed * 0.25)); if (dt <= 0) dt = 1e-4;
    let w0 = c.hz * 6.2832;
    for (let i = 0; i < this.n; i++, w0 *= soft) {
      const bi = this.first + i, p = rig.parent[bi], x = this.tip[i], v = this.vel[i], o = this.old[i]; rig.anchor(bi, base); rest.copy(this.dir[i]).applyQuaternion(rig.quat[p]); if (hang > 0) rest.lerp(down, hang * (i ? 1 : 0.6)).normalize();
      const l = this.len[i] * rig.scale[p].y; tgt.copy(base).addScaledVector(rest, l);
      if (!this.live || frame.teleport) { x.copy(tgt); v.set(0, 0, 0); o.copy(tgt); }
      else {
        x.applyMatrix4(frame.m); v.applyQuaternion(frame.q); o.applyMatrix4(frame.m); u.subVectors(tgt, o).divideScalar(dt); if (u.lengthSq() > 900) u.setLength(30); o.copy(tgt);
        // what the air does to it: trails behind its own motion, leans with the wind, ripples
        d.subVectors(wind, u).multiplyScalar(lag * (0.6 + 0.4 * i)); if (c.wave) { side.crossVectors(rest, down); if (side.lengthSq() < 0.05) side.set(1, 0, 0); side.normalize(); const k = c.wave * l * (0.25 + Math.min(1.6, speed * 0.35)); d.addScaledVector(side, k * Math.sin(this.clock * 7.3 - i * 1.15)); side.cross(rest); d.addScaledVector(side, k * 0.7 * Math.sin(this.clock * 9.1 - i * 1.3 + 1)); }
        // exact solution of  y'' + 2 z w y' + w² (y − d) = 0  over the frame
        const w = w0, a = z * w, wd = w * Math.sqrt(1 - z * z), e = Math.exp(-a * dt), cs = Math.cos(wd * dt), sn = Math.sin(wd * dt) / wd;
        for (let k = 0; k < 3; k++) { const y0 = x.getComponent(k) - (tgt.getComponent(k) - u.getComponent(k) * dt) - d.getComponent(k), v0 = v.getComponent(k) - u.getComponent(k); x.setComponent(k, tgt.getComponent(k) + d.getComponent(k) + e * (y0 * cs + (v0 + a * y0) * sn)); v.setComponent(k, u.getComponent(k) + e * (v0 * cs - (a * v0 + w * w * y0) * sn)); }
        for (const b of this.balls) { t.copy(b.at).applyMatrix4(rig.world[b.b]); side.subVectors(x, t); const m = side.length(); if (m < b.r && m > 1e-5) { side.multiplyScalar(1 / m); x.copy(t).addScaledVector(side, b.r); const vn = v.dot(side); if (vn < 0) v.addScaledVector(side, -vn); } }
      }
      // keep the length and the reach
      d.subVectors(x, base); const m = d.length() || 1; d.divideScalar(m); const cm = Math.cos(c.max ?? 1.1), dot = d.dot(rest); if (dot < cm) { t.copy(d).addScaledVector(rest, -dot); if (t.lengthSq() < 1e-8) t.set(0, 0, -1); t.normalize(); d.copy(rest).multiplyScalar(cm).addScaledVector(t, Math.sqrt(1 - cm * cm)); }
      x.copy(base).addScaledVector(d, l); rest.copy(this.dir[i]).applyQuaternion(rig.quat[p]); q.setFromUnitVectors(rest, d).multiply(rig.quat[p]); rig.set(bi, base, q, rig.scale[p]);
    }
    this.live = true;
  }
}
