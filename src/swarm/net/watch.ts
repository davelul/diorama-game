/** What the host sees of its own world, once for all guests: which things have left their line, which pests have changed, what happened. teller.ts makes of it what each guest is told. */
import { FF, TICK, type Foe, type HurtSrc, type SwarmEvent, type SwarmState } from '../types';
import { isNamed } from './foes';
import { Lane, Papers, type PaperName } from './papers';
import { KINDS, type Kind, type Line, type World } from './things';

/** somebody or something the guests know about; `ver` counts what there has been to say of it */
export interface Track { id: number; ver: number; mark: number; /** tick it vanished, -1 = still here */ gone: number; /** who took it or felled it, -1 */ by: number }
export interface ThingTrack extends Track { e: { id: number }; l: Line; r0: number }
export interface FoeTrack extends Track { f: Foe; /** how fast it really comes forward */ v: number; /** it has been shoved, and will end up this much further on */ sx: number; sz: number; act: string; actAt: number; alt: number; scale: number; flags: number; hp: number; el: number; type: string; /** null: it was taken away without a word */ src: HurtSrc | null }
export interface Table { kind: Kind<{ id: number }, Line>; all: Map<number, ThingTrack>; fresh: ThingTrack[] }

/** Pushes on their way, as the rules have them (u/s). They die away by 7 a second (World.drag): of what is left, this many seconds' worth is still to come within the 0.3 s until a guest sees it. */
export type Insides = (id: number) => { kx: number; kz: number; /** where it rushes to, how fast, and how long it goes on with what it is doing */ fx: number; fz: number; a: number; t: number; slowT: number; slowK: number } | null; const REST = 0.13; /** weaker than this: it is on its own feet again */ const CALM = 1;

export class Watch implements World {
  /** ticks in which the world moved */ p = 0; shift = 0; readonly tables: Table[] = KINDS.map((kind) => ({ kind, all: new Map(), fresh: [] })); readonly foes = new Map<number, FoeTrack>(); freshFoes: FoeTrack[] = []; events: SwarmEvent[] = [];
  readonly lanes: Record<PaperName, Lane> = { vitals: new Lane(), affairs: new Lane(), sums: new Lane() }; private papers = new Papers(); private key = '';
  constructor(readonly s: SwarmState, readonly insides: Insides) { this.p = Math.round(s.time / TICK) - 1; this.look([], true); }
  /** After every step of the rules. `moved`: the world did not stand still. */
  /** somebody came or went between two ticks, or before the first one: nobody may be told the old list */
  people(): void { this.lanes.vitals.write(this.papers.vitals(this.s)); }
  /** the world stands still: what changed since the papers were last written is told now, not when it goes on */
  still(): void { const L = this.lanes, s = this.s; L.vitals.write(this.papers.vitals(s)); L.affairs.write(this.papers.affairs(s)); L.sums.write(this.papers.sums(s)); }
  look(ev: SwarmEvent[], moved: boolean): void {
    const s = this.s; this.events = ev; if (moved) this.p++; this.shift = this.p - Math.round(s.time / TICK); this.freshFoes = []; for (const t of this.tables) t.fresh = [];
    const fell = new Map<number, { by: number; src: HurtSrc }>(), acted = new Set<number>(); for (const e of ev) if (e.e === 'die') fell.set(e.id, e); else if (e.e === 'act') acted.add(e.id);
    this.crowd(fell, acted, moved); for (const t of this.tables) this.things(t); this.write();
  }
  private crowd(fell: Map<number, { by: number; src: HurtSrc }>, acted: Set<number>, moved: boolean): void {
    const p = this.p, k = ++this.mark; for (const f of this.s.foes) {
      const t = this.foes.get(f.id); if (!t) { const n: FoeTrack = { id: f.id, f, ver: 0, mark: k, gone: -1, by: -1, src: null, v: f.speed, sx: 0, sz: 0, act: f.act, actAt: p, alt: f.alt, scale: f.scale, flags: f.flags, hp: f.hp, el: f.mark ?? 0, type: f.type }; this.foes.set(f.id, n); this.freshFoes.push(n); continue; }
      t.mark = k; if (moved) this.pace(t); const deed = f.act !== t.act || acted.has(f.id), named = isNamed(f.flags); if (deed) { t.act = f.act; t.actAt = p; }
      if (deed || f.flags !== t.flags || Math.abs(f.alt - t.alt) > 0.45 || Math.abs(f.scale - t.scale) > 0.06 || f.type !== t.type || (named && (f.mark ?? 0) !== t.el) || (named && k % 4 === 0 && Math.abs(f.hp - t.hp) > f.maxHp * 0.003)) { t.ver++; t.flags = f.flags; t.alt = f.alt; t.scale = f.scale; t.hp = f.hp; t.el = f.mark ?? 0; t.type = f.type; }
    }
    if (this.foes.size > this.s.foes.length) for (const [id, t] of this.foes) if (t.mark !== k) { const e = fell.get(id); t.gone = p; if (e) { t.by = e.by; t.src = e.src; } this.foes.delete(id); }
  }
  private mark = 0;
  /** What it does of its own accord, and what is done to it. Only a push goes on by itself; whoever is dragged along or jostled in a throng also moves against their will, but stops where they are. So we ask the rules instead of guessing from the last step. */
  private pace(t: FoeTrack): void {
    const f = t.f, m = this.insides(f.id), kx = m?.kx ?? 0, kz = m?.kz ?? 0, pushed = kx * kx + kz * kz > CALM * CALM; t.sx = pushed ? kx * REST : 0; t.sz = pushed ? kz * REST : 0; if (pushed || f.speed <= 0) return;
    const on = ((f.x - f.px) * Math.sin(f.dir) + (f.z - f.pz) * Math.cos(f.dir)) / TICK; t.v += (Math.max(-f.speed, Math.min(f.speed * 1.5, on)) - t.v) * 0.2;
  }
  private things(t: Table): void {
    const p = this.p, m = this.mark, l = t.kind.list(this.s); for (const e of l) {
      let q = t.all.get(e.id); const r = (e as { r?: number }).r ?? 0; if (!q) { q = { id: e.id, e, ver: 0, mark: m, gone: -1, by: -1, l: t.kind.take(e, p, this, null, r), r0: r }; t.all.set(e.id, q); t.fresh.push(q); continue; }
      q.mark = m; if (t.kind.left(e, q.l, p, this)) { q.l = t.kind.take(e, p, this, q.l, q.r0); q.ver++; } q.r0 = r;
    }
    if (t.all.size > l.length) for (const [id, q] of t.all) if (q.mark !== m) { q.gone = p; q.by = (q.e as { to?: number }).to ?? -1; t.all.delete(id); }
  }
  private write(): void {
    const s = this.s, L = this.lanes, k = s.tick, d = s.draft, key = [s.phase, s.level, s.event, d?.seq, d?.picked.join(), s.chest?.seq, s.shop?.seq, s.heroes.length].join('|'), turn = key !== this.key; this.key = key;
    if (turn || k % 2 === 0) L.vitals.write(this.papers.vitals(s)); if (turn || k % 6 === 0) L.affairs.write(this.papers.affairs(s)); if (k % (s.phase === 'play' ? 30 : 6) === 0 || (turn && s.phase !== 'draft')) /* the last gold is still being fetched while the report is written */ L.sums.write(this.papers.sums(s));
  }
}
