/** What each arena does by itself (StageDef.trick): hay that comes loose, a bell, gusts, walls of sand, geysers, a train. Announced on the ground, and it does not ask whom it hits. Tells carry ids of -9 and below. */
import type { Hand } from './hand';
import type { World } from './world';

interface Run { x: number; z: number; dir: number; r: number; len: number; t: number; dur: number; hit: Set<number>; path: boolean }
interface Due { x: number; z: number; dir: number; at: number }
export class Tricks {
  private next: number; private due: Due[] = []; private readonly runs: Run[] = []; private total = 0; private readonly seg: number[] = [];
  constructor(readonly w: World) { const t = w.stage.trick; this.next = t.every * 0.7; const p = t.effect.path; if (p) for (let i = 0; i < p.length; i++) { this.seg.push(this.total); const q = p[(i + 1) % p.length]; this.total += Math.hypot(q[0] - p[i][0], q[1] - p[i][1]); } }
  /** now, for tests and pictures */ force(): void { this.next = 0; }
  step(dt: number, calm: boolean): void {
    const w = this.w, t = w.stage.trick, e = t.effect; if (!calm || this.next > 1) this.next -= dt; if (this.next <= 0) { this.next = t.every * w.rng.range(0.85, 1.15); this.announce(); }
    for (let i = 0; i < this.due.length; i++) { const d = this.due[i]; if (w.now < d.at) continue; this.due.splice(i--, 1); this.fire(d); }
    for (let i = 0; i < this.runs.length; i++) { const q = this.runs[i]; q.t += dt; if (e.kind === 'zone') this.wave(q); else if (q.path) this.train(q); else this.front(q, dt); if (q.t >= q.dur) this.runs.splice(i--, 1); }
  }
  private announce(): void {
    const w = this.w, t = w.stage.trick, e = t.effect, r = w.rng, up = w.heroes.filter((h) => h.h.state === 'alive'); if (!up.length) return; const g = w.grid, tell = (i: number, d: Due, r1: number, len: number, dur: number): void => { this.due.push(d); w.emit({ e: 'tell', id: -9 - i, x: d.x, z: d.z, r: r1, dir: d.dir, len, dur }); };
    if (e.path) { tell(0, { x: e.path[0][0], z: e.path[0][1], dir: 0, at: w.now + t.warn }, e.r, e.len ?? 10, t.warn); return; }
    if (e.kind === 'zone') { const at = e.at ?? []; if (at.length > 1) { const h = r.pick(up).h; let b = 0, bd = 1e9; at.forEach((p, i) => { const d = (p[0] - h.x) ** 2 + (p[1] - h.z) ** 2; if (d < bd) { bd = d; b = i; } }); for (let i = 0; i < e.n; i++) { const p = at[(b + i) % at.length], d = { x: p[0], z: p[1], dir: 0, at: w.now + t.warn + i * 0.55 }; if (i) { const k = i; w.after(i * 0.55, () => tell(k, d, e.r, 0, t.warn)); } else tell(0, d, e.r, 0, t.warn); } }
      else for (let i = 0; i < e.n; i++) { const h = r.pick(up).h, p = at[0] ?? [h.x + r.range(-9, 9), h.z + r.range(-7, 7)]; tell(i, { x: p[0], z: p[1], dir: 0, at: w.now + t.warn }, e.r, 0, t.warn); } return; }
    const len = e.len ?? 40; for (let i = 0; i < e.n; i++) {
      const h = r.pick(up).h, wide = e.kind === 'wind', dir = (e.dir ?? (wide ? Math.PI / 2 + (r.next() < 0.25 ? Math.PI : 0) : r.range(0, 6.283))) + r.range(-0.25, 0.25), back = Math.min(len * 0.45, wide ? 45 : 18), s = Math.sin(dir), c = Math.cos(dir), off = (i === 0 ? r.range(-1, 1) * (wide ? 6 : 5) : r.sign() * r.range(5, 11)); const x = h.x - s * back + c * off, z = h.z - c * back - s * off, p = { x, z }; if (!wide) g.clampIn(p, 1); tell(i, { x: p.x, z: p.z, dir, at: w.now + t.warn }, e.r, len, t.warn);
    }
  }
  private fire(d: Due): void {
    const w = this.w, t = w.stage.trick, e = t.effect, len = e.len ?? 0; const single = e.kind === 'zone' && (e.at?.length ?? 0) > 1, dur = single ? 1.6 : t.dur; w.emit({ e: 'arena', what: t.id, x: d.x, z: d.z, r: e.r, dur, ...(e.kind === 'zone' ? {} : { dir: d.dir, len }) });
    if (e.kind === 'zone' && (e.r <= 8 || single)) { w.emit({ e: 'burst', what: 'arena', x: d.x, z: d.z, r: e.r }); for (const m of w.query(d.x, d.z, e.r)) { const dx = m.f.x - d.x, dz = m.f.z - d.z, q = Math.hypot(dx, dz) || 1; if (e.push) w.push(m, dx / q * e.push, dz / q * e.push); if (e.stun) w.ail(m, 'stun', e.stun); if (e.dmg) w.hurt(m, this.harm(e.dmg, m.f.maxHp, m.boss), { by: -1, src: 'arena', pure: true }); } for (const h of w.heroes) if (h.h.state === 'alive' && (h.h.x - d.x) ** 2 + (h.h.z - d.z) ** 2 < e.r ** 2 && e.dmg) w.strike(h, d.x, d.z, this.sting(e.dmg), null); return; }
    this.runs.push({ x: d.x, z: d.z, dir: d.dir, r: e.r, len, t: 0, dur: t.dur, hit: new Set(), path: !!e.path });
  }
  /** pests: a good part of what they have, and more as the night goes on; bosses shrug */ private harm(dmg: number, hp: number, boss: boolean): number { return boss ? dmg : dmg + hp * 0.45; }
  /** figures: a fixed blow, well below a third of a full figure's health */ private sting(dmg: number): number { return Math.min(28, dmg * 0.35) * this.w.dmgK; }
  /** a ring that runs outward from a bell */
  private wave(q: Run): void { const w = this.w, e = w.stage.trick.effect, rr = q.r * Math.min(1, q.t / q.dur); for (const m of w.query(q.x, q.z, rr)) { if (q.hit.has(m.f.id)) continue; q.hit.add(m.f.id); const dx = m.f.x - q.x, dz = m.f.z - q.z, d = Math.hypot(dx, dz) || 1; if (e.push) w.push(m, dx / d * e.push, dz / d * e.push); if (e.stun) w.ail(m, 'stun', e.stun); if (e.dmg) w.hurt(m, this.harm(e.dmg, m.f.maxHp, m.boss), { by: -1, src: 'arena', pure: true }); } for (const h of w.heroes) { const k = -1 - h.slot; if (h.h.state !== 'alive' || q.hit.has(k) || (h.h.x - q.x) ** 2 + (h.h.z - q.z) ** 2 > rr * rr) continue; q.hit.add(k); h.mire(0.6, 0.8); } }
  /** bales, sand and gusts: something that travels from the start of the lane to its end */
  private front(q: Run, dt: number): void {
    const w = this.w, e = w.stage.trick.effect, s = Math.sin(q.dir), c = Math.cos(q.dir), at = q.t / q.dur * q.len, wide = e.kind === 'wind' || q.r > 4, thick = e.kind === 'wind' ? q.r : wide ? 1.5 : q.r; const cx = q.x + s * at, cz = q.z + c * at; if (at > q.len) return;
    const inside = (x: number, z: number, r: number): boolean => { const dx = x - cx, dz = z - cz; return wide ? Math.abs(dx * s + dz * c) < thick + r && Math.abs(dx * c - dz * s) < q.r + r : dx * dx + dz * dz < (q.r + r) ** 2; };
    for (const m of w.query(cx, cz, wide ? Math.hypot(q.r, thick) : q.r)) { if (!inside(m.f.x, m.f.z, m.r)) continue; if (e.slow) w.ail(m, 'slow', 0.6, e.slow); if (e.dmg && !q.hit.has(m.f.id)) { q.hit.add(m.f.id); const side = (m.f.x - cx) * c - (m.f.z - cz) * s > 0 ? 1 : -1; w.push(m, (s * 0.6 + c * side) * (e.push ?? 0), (c * 0.6 - s * side) * (e.push ?? 0)); if (w.hurt(m, this.harm(e.dmg, m.f.maxHp, m.boss), { by: -1, src: 'arena', pure: true })) continue; } else if (!e.dmg && e.push && !m.boss) { m.f.x += s * e.push * dt / Math.sqrt(m.mass); m.f.z += c * e.push * dt / Math.sqrt(m.mass); } }
    for (const h of w.heroes) { if (h.h.state !== 'alive' || !inside(h.h.x, h.h.z, 0.4)) continue; if (e.slow) h.mire(e.slow, 0.25); if (e.push && (wide || !e.dmg)) this.carry(h, s * e.push * dt, c * e.push * dt); if (e.dmg && !q.hit.has(-1 - h.slot)) { if (w.strike(h, cx, cz, this.sting(e.dmg), null)) q.hit.add(-1 - h.slot); } }
  }
  private carry(h: Hand, dx: number, dz: number): void { if (h.h.dashT > 0) return; const p = this.w.free(h.h.x + dx, h.h.z + dz, 0.45); if (!this.w.stage.land.blocked?.(p.x, p.z)) { h.h.x = p.x; h.h.z = p.z; } }
  /** a train on its track */
  private train(q: Run): void {
    const w = this.w, e = w.stage.trick.effect, p = e.path!, head = q.t / q.dur * (this.total + q.len); for (let s = Math.max(0, head - q.len); s <= Math.min(this.total, head); s += 1.2) { let i = 0; while (i + 1 < this.seg.length && this.seg[i + 1] <= s) i++; const a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = (s - this.seg[i]) / l, x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l;
      for (const m of w.query(x, z, q.r)) { if (q.hit.has(m.f.id)) continue; q.hit.add(m.f.id); const side = (m.f.x - x) * nx + (m.f.z - z) * nz > 0 ? 1 : -1; w.push(m, nx * side * (e.push ?? 6), nz * side * (e.push ?? 6)); w.hurt(m, this.harm(e.dmg ?? 60, m.f.maxHp, m.boss), { by: -1, src: 'arena', pure: true }); } for (const h of w.heroes) if (h.h.state === 'alive' && !q.hit.has(-1 - h.slot) && (h.h.x - x) ** 2 + (h.h.z - z) ** 2 < (q.r + 0.3) ** 2 && w.strike(h, x, z, this.sting(e.dmg ?? 60), null)) q.hit.add(-1 - h.slot); }
  }
}
