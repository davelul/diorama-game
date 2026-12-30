/** Every printed or handwritten scrap that sticks to something: one sheet of paper, cut up. */
import * as THREE from 'three';
import type { V3 } from '@/kit';
import { canvas, paperMat, texture, type Ctx } from './print';

export interface Area { u0: number; v0: number; u1: number; v1: number }
export class Sheet {
  private cv: HTMLCanvasElement; private c: Ctx; private rows: { y: number; h: number; x: number }[] = []; private top = 0; private P: number[] = []; private N: number[] = []; private UV: number[] = []; private I: number[] = [];
  constructor(readonly S = 2048, readonly k = 1, readonly o: Parameters<typeof paperMat>[1] = { cut: true, rough: 0.7 }) { [this.cv, this.c] = canvas(S, S); }
  /** draw something w × h px; returns where it is on the sheet */
  area(w: number, h: number, draw: (c: Ctx, w: number, h: number) => void): Area {
    const k = this.k, W = w, H = h; w = Math.round(w * k); h = Math.round(h * k); const S = this.S; let r = this.rows.filter((q) => q.h >= h && q.h < h * 1.7 + 40 && q.x + w <= S).sort((p, q) => p.h - q.h)[0];
    if (!r) { if (this.top + h <= S) { this.rows.push((r = { y: this.top, h, x: 0 })); this.top += h + 8; } else { r = this.rows.filter((q) => q.h >= h && q.x + w <= S)[0]; if (!r) { console.warn('[workshop] label sheet full'); r = { y: 0, h, x: 0 }; } } }
    const c = this.c, x = r.x, y = r.y; r.x += w + 8; c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.scale(w / W, h / H); draw(c, W, H); c.restore(); return { u0: (x + 0.5) / S, v0: 1 - (y + h - 0.5) / S, u1: (x + w - 0.5) / S, v1: 1 - (y + 0.5) / S };
  }
  /** any surface: f(u, v) with v = 0 at the bottom of the picture */
  patch(a: Area, nu: number, nv: number, f: (u: number, v: number) => V3, m?: THREE.Matrix4): void {
    const o = this.P.length / 3, p = new THREE.Vector3(), q: THREE.Vector3[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.set(...f(i / nu, j / nv)); if (m) p.applyMatrix4(m); q.push(p.clone()); this.P.push(p.x, p.y, p.z); this.UV.push(a.u0 + ((a.u1 - a.u0) * i) / nu, a.v0 + ((a.v1 - a.v0) * j) / nv); }
    const w = nu + 1, n = new THREE.Vector3(), e = new THREE.Vector3(), d = new THREE.Vector3(); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { e.copy(q[j * w + Math.min(nu, i + 1)]).sub(q[j * w + Math.max(0, i - 1)]); d.copy(q[Math.min(nv, j + 1) * w + i]).sub(q[Math.max(0, j - 1) * w + i]); n.crossVectors(e, d).normalize(); this.N.push(n.x, n.y, n.z); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = o + j * w + i; this.I.push(k, k + 1, k + w + 1, k, k + w + 1, k + w); }
  }
  /** one patch as a geometry of its own (for things that move) */
  static cut(a: Area, nu: number, nv: number, f: (u: number, v: number) => V3): THREE.BufferGeometry { const g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position, t = g.attributes.uv; for (let i = 0; i < p.count; i++) { const u = t.getX(i), v = t.getY(i); p.setXYZ(i, ...f(u, v)); t.setXY(i, a.u0 + (a.u1 - a.u0) * u, a.v0 + (a.v1 - a.v0) * v); } g.computeVertexNormals(); return g; }
  /** flat on a plane through `at` with yaw, lying down (face up) */
  lay(a: Area, at: V3, yaw: number, w: number, d: number, curl = 0): void { const c = Math.cos(yaw), s = Math.sin(yaw), n = curl ? 6 : 1; this.patch(a, n, n, (u, v) => { const x = (u - 0.5) * w, z = (0.5 - v) * d, r = Math.max(0, u + v - 1.35); return [at[0] + x * c + z * s, at[1] + curl * r * r * 2, at[2] - x * s + z * c]; }); }
  /** round a cylinder */
  wrap(a: Area, at: V3, r: number, yaw: number, h: number, arc: number, taper = 0): void { this.patch(a, 14, 1, (u, v) => { const t = yaw + (u - 0.5) * arc, R = r + taper * v; return [at[0] + Math.sin(t) * R, at[1] + v * h, at[2] + Math.cos(t) * R]; }); }
  /** upright, facing yaw */
  stand(a: Area, at: V3, yaw: number, w: number, h: number, lean = 0): void { const c = Math.cos(yaw), s = Math.sin(yaw); this.patch(a, 1, 1, (u, v) => { const x = (u - 0.5) * w, k = -lean * v * h; return [at[0] + x * c + k * s, at[1] + v * h, at[2] - x * s + k * c]; }); }
  mesh(name: string): THREE.Mesh { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.UV, 2)); g.setIndex(this.I); const m = new THREE.Mesh(g, paperMat(texture(this.cv, { aniso: 12 }), this.o)); m.receiveShadow = true; m.castShadow = false; m.name = name; return m; }
}
/** slightly irregular old label with a ruled border */
export function label(c: Ctx, w: number, h: number, o: { paper?: string; border?: string; r?: number; cut?: boolean } = {}): void {
  c.fillStyle = o.paper ?? '#ece0c4'; const r = o.r ?? 10; c.beginPath(); if (o.cut) { const k = 22; c.moveTo(k, 3); c.lineTo(w - k, 3); c.lineTo(w - 3, k); c.lineTo(w - 3, h - k); c.lineTo(w - k, h - 3); c.lineTo(k, h - 3); c.lineTo(3, h - k); c.lineTo(3, k); c.closePath(); } else c.roundRect(3, 3, w - 6, h - 6, r); c.fill(); const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(150,105,55,0.20)'); g.addColorStop(0.5, 'rgba(150,105,55,0.02)'); g.addColorStop(1, 'rgba(120,80,40,0.24)'); c.fillStyle = g; c.fill();
  if (o.border) { c.strokeStyle = o.border; c.lineWidth = Math.max(2, h * 0.018); const p = Math.max(9, h * 0.07); c.strokeRect(p, p, w - 2 * p, h - 2 * p); c.lineWidth *= 0.45; c.strokeRect(p * 1.5, p * 1.5, w - 3 * p, h - 3 * p); }
}
