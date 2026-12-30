/**
 * Things carried by water: boats, buoys, ducks, lily pads, a seal's head. One place that knows how to do it without shaking.
 * The height comes back from the graphics card a few frames late; `Water.heightAt` has already made a smooth curve of it (see Readback), and here a heavy body follows that curve
 * with critically damped springs, solved exactly, so the ride is the same at 30 and at 165 pictures a second.
 */
import * as THREE from 'three';

/** what a floater needs to know: a Water, or a Stream */
export interface Floats { heightAt(x: number, z: number): number | null; normalAt?(x: number, z: number, out: THREE.Vector3, span?: number): THREE.Vector3; readonly level?: number }
export interface FloatOptions {
  x: number; z: number; yaw?: number;
  /** half the length of water it rides on, units: 0.3 a buoy, 1.2 a rowing boat, 2 a ship. Bigger = calmer and heavier */
  span?: number;
  /** added to the height: draft < 0, a lily pad 0.02 */
  lift?: number;
  /** how much it tilts with the surface, 0..1 (default 1) */
  tilt?: number;
}
const UP = new THREE.Vector3(0, 1, 0), N = new THREE.Vector3(), Y = new THREE.Quaternion();
/** critically damped spring, exact for a goal that stands still during the step: s = [position, velocity] */
export function spring(s: { x: number; v: number }, goal: number, omega: number, dt: number): number { const d = s.x - goal, k = (s.v + omega * d) * dt, e = Math.exp(-omega * dt); s.v = (s.v - omega * k) * e; return (s.x = goal + (d + k) * e); }

export class Floater {
  x: number; z: number; yaw: number; span: number; lift: number; tilt: number;
  private h = { x: 0, v: 0 }; private a = { x: 0, v: 0 }; private b = { x: 0, v: 0 }; private born = false;
  constructor(private w: Floats, readonly o: THREE.Object3D, p: FloatOptions) { this.x = p.x; this.z = p.z; this.yaw = p.yaw ?? 0; this.span = p.span ?? 0.6; this.lift = p.lift ?? 0; this.tilt = p.tilt ?? 1; }
  /** height of the water under it as the body feels it */
  get y(): number { return this.h.x; }
  /** Move x, z, yaw as you like first, then call this once a frame. */
  update(dt: number): void {
    const y = this.w.heightAt(this.x, this.z) ?? (this.born ? this.h.x : this.w.level ?? this.o.position.y), om = 11 / Math.sqrt(Math.max(0.25, this.span));
    N.set(0, 1, 0); if (this.tilt > 0) this.w.normalAt?.(this.x, this.z, N, Math.max(0.4, this.span)); const nx = (N.x / N.y) * this.tilt, nz = (N.z / N.y) * this.tilt;
    if (!this.born) { this.born = true; this.h.x = y; this.a.x = nx; this.b.x = nz; }
    if (dt > 0) { spring(this.h, y, om, dt); spring(this.a, nx, om * 0.7, dt); spring(this.b, nz, om * 0.7, dt); }
    const o = this.o; o.position.set(this.x, this.h.x + this.lift, this.z); o.quaternion.setFromUnitVectors(UP, N.set(this.a.x, 1, this.b.x).normalize()).multiply(Y.setFromAxisAngle(UP, this.yaw));
  }
}
/** Turn toward `goal` the short way round, smoothly: for swimmers whose heading comes from their course. s.x is kept near `goal`, so it can be used as an angle as it is. */
export function turn(s: { x: number; v: number }, goal: number, omega: number, dt: number): number { const T = Math.PI * 2, g = s.x + ((((goal - s.x) % T) + T * 1.5) % T) - Math.PI; return spring(s, g, omega, dt); }
