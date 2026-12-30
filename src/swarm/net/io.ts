/**
 * One description per record, for both directions: `Io` either writes what it is given or gives back what it reads, and always returns the value as the other side has it.
 * So writer and reader cannot drift apart, and the host knows to the bit what its guests know.
 */
import { WireError, type BitReader, type BitWriter } from '@/net/bits';
import { canon, readDelta, readValue, writeDelta, writeValue, type Json } from '@/net/value';

const TAU = Math.PI * 2;
export interface Place { x: number; z: number }
export abstract class Io {
  /** places are told relative to this one (the guest's own figure), finely while they are near */ ref: Place = { x: 0, z: 0 };
  /** whole number 0 … 2^n - 1; larger ones are cut off */ abstract n(v: number, n: number): number;
  abstract bit(v: boolean): boolean;
  /** 0, 1, 2 … without a limit, small ones cheap */ abstract uv(v: number): number;
  abstract sv(v: number): number;
  abstract json(v: unknown): Json;
  abstract delta(a: Json, b: Json): Json;
  /** in steps of `step` from `lo` */
  q(v: number, step: number, n: number, lo = 0): number { return lo + this.n(Math.round((v - lo) / step), n) * step; }
  /** the same, signed */ s(v: number, step: number, n: number): number { const h = 1 << (n - 1); return (this.n(Math.round(v / step) + h, n) - h) * step; }
  /** angle, -π … π */ a(v: number, n: number): number { const k = 1 << n, q = this.n(((Math.round(v / TAU * k) % k) + k) % k, n); return (q >= k / 2 ? q - k : q) / k * TAU; }
  /** one of a list both sides have */
  of<T>(l: readonly T[], v: T, n: number): T { const i = this.n(Math.max(0, l.indexOf(v)), n); if (i >= l.length) throw new WireError('name'); return l[i]; }
  /** 23 bits: within 32 units of `ref` to 1/32 u, further away to 1/16 u */
  at(o: Place): void {
    const dx = Math.round((o.x - this.ref.x) * 32), dz = Math.round((o.z - this.ref.z) * 32), far = this.bit(!(dx >= -1024 && dx < 1024 && dz >= -1024 && dz < 1024));
    if (far) { o.x = this.s(o.x, 1 / 16, 11); o.z = this.s(o.z, 1 / 16, 11); } else { o.x = this.ref.x + (this.n(dx + 1024, 11) - 1024) / 32; o.z = this.ref.z + (this.n(dz + 1024, 11) - 1024) / 32; }
  }
  /** anywhere, to 1/1024 u */ exact(o: Place): void { o.x = this.s(o.x, 1 / 1024, 18); o.z = this.s(o.z, 1 / 1024, 18); }
}
export class Out extends Io {
  constructor(readonly w: BitWriter) { super(); }
  get size(): number { return this.w.bitLength; }
  n(v: number, n: number): number { const m = n === 32 ? 0xffffffff : (1 << n) - 1; v = v > 0 ? Math.min(m, Math.floor(v)) : 0; this.w.bits(v, n); return v; }
  bit(v: boolean): boolean { this.w.bit(v); return v; }
  uv(v: number): number { v = v > 0 ? Math.min(0xffffffff, Math.floor(v)) : 0; this.w.uv(v); return v; }
  sv(v: number): number { v = v > -2e9 && v < 2e9 ? Math.round(v) : 0; this.w.sv(v); return v; }
  json(v: unknown): Json { const c = canon(v); writeValue(this.w, c); return c; }
  delta(a: Json, b: Json): Json { writeDelta(this.w, a, b); return b; }
}
export class In extends Io {
  constructor(readonly r: BitReader) { super(); }
  n(_v: number, n: number): number { return this.r.bits(n); }
  bit(_v?: boolean): boolean { return this.r.bit(); }
  uv(_v?: number): number { return this.r.uv(); }
  sv(_v?: number): number { return this.r.sv(); }
  json(_v?: unknown): Json { return readValue(this.r); }
  delta(a: Json, _b?: Json): Json { return readDelta(this.r, a); }
}
