/** Bit-level writer/reader. The reader never reads past the end: malformed input throws `WireError`, which callers catch at the message boundary. */
export class WireError extends Error {}

const scratch = new DataView(new ArrayBuffer(8));
const enc = new TextEncoder(), dec = new TextDecoder();

export class BitWriter {
  private buf: Uint8Array; private pos = 0; /* whole bytes written */ private cur = 0; private n = 0; /* bits pending in cur (0..7) */
  constructor(cap = 2048) { this.buf = new Uint8Array(cap); }
  get bitLength(): number { return this.pos * 8 + this.n; }
  reset(): this { this.pos = 0; this.cur = 0; this.n = 0; return this; }
  private push(b: number): void {
    if (this.pos === this.buf.length) { const g = new Uint8Array(this.buf.length * 2); g.set(this.buf); this.buf = g; }
    this.buf[this.pos++] = b;
  }
  /** Lowest `n` bits of `v`, n ≤ 32. */
  bits(v: number, n: number): void {
    v = n === 32 ? v >>> 0 : v & ((1 << n) - 1);
    while (n > 0) {
      const take = Math.min(8 - this.n, n);
      this.cur |= (v & ((1 << take) - 1)) << this.n;
      this.n += take; n -= take; v = v >>> take;
      if (this.n === 8) { this.push(this.cur); this.cur = 0; this.n = 0; }
    }
  }
  bit(b: boolean | number): void {
    if (b) this.cur |= 1 << this.n;
    if (++this.n === 8) { this.push(this.cur); this.cur = 0; this.n = 0; }
  }
  /** Unsigned varint in 4-bit groups, 0 ≤ v < 2^32. */
  uv(v: number): void {
    v = v >>> 0;
    while (v > 15) { this.bits((v & 15) << 1 | 1, 5); v = v >>> 4; }
    this.bits(v << 1, 5);
  }
  /** Signed int32, tuned for "almost always 0 or tiny". */
  sv(v: number): void {
    if (v === 0) { this.bit(0); return; }
    this.bit(1);
    const z = v > 0 ? (v - 1) * 2 : (-v - 1) * 2 + 1;
    if (z < 8) { this.bit(0); this.bits(z, 3); }
    else if (z < 72) { this.bits(1, 2); this.bits(z - 8, 6); }
    else if (z < 1096) { this.bits(3, 3); this.bits(z - 72, 10); }
    else if (z < 66632) { this.bits(7, 4); this.bits(z - 1096, 16); }
    else { this.bits(15, 4); this.bits(z, 32); }
  }
  f32(v: number): void { scratch.setFloat32(0, v); this.bits(scratch.getUint32(0), 32); }
  f64(v: number): void { scratch.setFloat64(0, v); this.bits(scratch.getUint32(0), 32); this.bits(scratch.getUint32(4), 32); }
  utf8(s: string): void { const b = enc.encode(s); this.uv(b.length); for (let i = 0; i < b.length; i++) this.bits(b[i], 8); }
  align(): void { if (this.n) { this.push(this.cur); this.cur = 0; this.n = 0; } }
  /** Byte-aligned append. */
  raw(b: Uint8Array): void { this.align(); for (let i = 0; i < b.length; i++) this.push(b[i]); }
  finish(): Uint8Array<ArrayBuffer> { this.align(); return this.buf.slice(0, this.pos) as Uint8Array<ArrayBuffer>; }
}

export class BitReader {
  private p = 0; /* bit position */ private readonly end: number;
  constructor(private readonly buf: Uint8Array) { this.end = buf.length * 8; }
  get remaining(): number { return this.end - this.p; }
  bits(n: number): number {
    if (this.p + n > this.end) throw new WireError('short read');
    let v = 0, got = 0;
    while (got < n) {
      const o = this.p & 7, take = Math.min(8 - o, n - got);
      const part = (this.buf[this.p >> 3] >> o) & ((1 << take) - 1);
      v += part * 2 ** got; got += take; this.p += take;
    }
    return v;
  }
  bit(): boolean { if (this.p >= this.end) throw new WireError('short read'); const b = (this.buf[this.p >> 3] >> (this.p & 7)) & 1; this.p++; return b === 1; }
  uv(max = 0xffffffff): number {
    let v = 0, m = 1;
    for (let i = 0; i < 8; i++) { const g = this.bits(5); v += (g >> 1) * m; if (!(g & 1)) { if (v > max) throw new WireError('uv range'); return v; } m *= 16; }
    throw new WireError('uv length');
  }
  sv(): number {
    if (!this.bit()) return 0;
    let z: number;
    if (!this.bit()) z = this.bits(3);
    else if (!this.bit()) z = this.bits(6) + 8;
    else if (!this.bit()) z = this.bits(10) + 72;
    else if (!this.bit()) z = this.bits(16) + 1096;
    else z = this.bits(32);
    return z % 2 ? -((z - 1) / 2) - 1 : z / 2 + 1;
  }
  f32(): number { scratch.setUint32(0, this.bits(32)); return scratch.getFloat32(0); }
  f64(): number { scratch.setUint32(0, this.bits(32)); scratch.setUint32(4, this.bits(32)); return scratch.getFloat64(0); }
  utf8(max = 4096): string { const n = this.uv(max); if (n * 8 > this.remaining) throw new WireError('short string'); const b = new Uint8Array(n); for (let i = 0; i < n; i++) b[i] = this.bits(8); return dec.decode(b); }
  align(): void { this.p = (this.p + 7) & ~7; }
  rest(): Uint8Array { this.align(); return this.buf.subarray(this.p >> 3); }
}
