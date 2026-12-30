/** Things that hang in the world: the bar under your feet, friends' names, what the place beside you is for, and arrows at the edge to what cannot be seen. Positions are transforms; nothing is measured. */
import { View, el, h, q, setClass, setHidden, setHtml, setText, setVar, t } from '@/ui/dom';
import { playerSign } from '@/ui/icons';
import { heroPic, pestPic } from '@/ui/pictures';
import { FF, type Shrine, type SwarmHero } from '../../types';
import { playerName } from '../book';
import { dropIcon, eventIcon, shrineIcon } from '../icons';
import { N } from '../strings';
import { canBeHelped, isTouch, keyCap, mine, move, type Ctx } from './ctx';

interface Mark { el: HTMLElement; arr: HTMLElement; x: number; y: number; seen: number; off: boolean; side: number }
class Tag extends View { // over a friend's head
  private name!: HTMLElement; private bar!: HTMLElement; private ring!: HTMLElement; private num!: HTMLElement; private key = '';
  constructor(readonly slot: number) { super('n-tag'); }
  protected build(): void { this.key = ''; this.name = h('b'); this.bar = h('i'); this.num = h('span.num'); this.ring = h('div.n-help', { hidden: true }, this.num); this.root.append(this.name, h('div.n-tbar', null, this.bar), this.ring); }
  set(x: SwarmHero, own: boolean, down: boolean): void {
    const k = x.name + x.color + x.hero; if (k !== this.key) { this.key = k; this.name.innerHTML = own ? '' : playerSign(x.id); if (!own) this.name.append(playerName(x)); setVar(this.root, '--pc', `var(--p${x.color})`); }
    move(this.bar, `scaleX(${q(x.maxHp > 0 ? x.hp / x.maxHp : 0, 60)})`); setClass(this.root, 'low', x.hp < x.maxHp * 0.3); setClass(this.root, 'down', x.state === 'down'); setHidden(this.ring, !down); if (down) { setText(this.num, Math.ceil(x.downT)); setVar(this.ring, '--f', q(x.reviveP, 60)); }
  }
}
export class WorldMarks extends View {
  private tags: Tag[] = []; private marks = new Map<number, Mark>(); private frame = 0; private chests: { id: number; x: number; z: number; gold: boolean }[] = []; private thief = -1; /** a lamp or fountain one stands at: it needs no key, but it says how far it has come */ private inside = -1; private slowT = 0; private place: Shrine | null = null; private stall: Shrine | null = null; private use!: HTMLElement; private useK!: HTMLElement; private useT!: HTMLElement; private useI!: HTMLElement; private nearId = -2; private site: { x: number; z: number; t: number; id: 'siege' | 'rain' } | null = null; private pings: { x: number; z: number; t: number; by: number; id: number }[] = []; private pid = 0; private dt = 0;
  private solid: DOMRect[] = []; private readonly taken: { x: number; y: number }[] = []; private solidT = 0; /** one rem in sixteenths: how big things are drawn here */ private u = 1;
  constructor(private c: Ctx, /** what an arrow must not lie on */ private corners: () => Element[]) { super('n-world'); }
  protected build(): void { this.tags = []; this.marks.clear(); this.nearId = -2; this.useI = h('span.n-ui'); this.useK = h('span.kb'); this.useT = h('b'); this.use = h('button.n-use', { hidden: true, tabindex: -1, on: { click: () => this.c.send({ t: 'use' }) } }, this.useI, this.useK, this.useT); this.root.append(this.use); }
  protected override onDispose(): void { for (const x of this.tags) x.dispose(); }
  ping(x: number, z: number, by: number): void { this.pings.push({ x, z, t: 4, by, id: 900000 + this.pid++ % 50 }); }
  spot(x: number, z: number, dur: number, id: 'siege' | 'rain'): void { this.site = { x, z, t: dur, id }; }
  update(dt: number): void {
    const { s, slot } = this.c, me = mine(this.c); if (!me) return; this.frame++; this.dt = dt; this.taken.length = 0;
    for (let i = 0; i < s.heroes.length; i++) { const x = s.heroes[i]; let g = this.tags[i]; if (!g) this.tags[i] = g = new Tag(i).mount(this.root); const own = i === slot, help = canBeHelped(s, x), p = x.state === 'gone' ? null : this.c.project(x.x, own && x.state === 'alive' ? 0 : 2.5, x.z), show = !!p && p.on && (!own || (x.state === 'alive' ? x.hp < x.maxHp * 0.995 : help)); setHidden(g.root, !show); setClass(g.root, 'own', own); if (show && p) { g.set(x, own, help); move(g.root, `translate(${Math.round(p.x)}px, ${Math.round(own ? p.y + (x.state === 'alive' ? 16 : 0) : /* not under the clock */ Math.max(p.y, 132 * this.u))}px)`); }
      if (!own && x.state !== 'gone' && p && !p.on) this.mark(-10 - i, x.x, 1, x.z, () => heroPic(x.hero) + playerSign(x.id), help ? 'mate bad' : 'mate', `var(--p${x.color})`); }
    if ((this.slowT -= dt) <= 0) this.look(me); if ((this.solidT -= dt) <= 0) { this.solidT = 1.2; this.u = (parseFloat(document.documentElement.style.fontSize) || 16) / 16; this.solid = this.corners().map((e) => e.getBoundingClientRect()); }
    for (let i = 0; i < s.bosses.length; i++) { const f = s.foes.find((y) => y.id === s.bosses[i]); if (f) this.mark(f.id, f.x, 1.2, f.z, () => pestPic(f.type, false), 'bad big'); }
    if (this.thief >= 0) { const f = s.foes.find((y) => y.id === this.thief); if (f) this.mark(f.id, f.x, 1, f.z, () => eventIcon('thief', 'sm'), 'loot'); }
    for (const c of this.chests) this.mark(1e7 + c.id, c.x, 0.6, c.z, () => dropIcon(c.gold ? 'goldchest' : 'chest', 'sm'), 'loot');
    if (this.place) { const p = this.place; this.mark(2e7 + p.id, p.x, 1, p.z, () => shrineIcon(p.kind, 'sm'), 'place'); } if (this.stall) { const p = this.stall; this.mark(2e7 + p.id, p.x, 1, p.z, () => shrineIcon('stall', 'sm'), 'place'); }
    if (s.spot && s.event === 'siege') this.mark(-1, s.spot.x, 0.5, s.spot.z, () => eventIcon('siege', 'sm'), 'loot big'); else if (this.site) { if ((this.site.t -= dt) <= 0 || !s.event) this.site = null; else { const { x, z, id } = this.site; this.mark(-1, x, 0.5, z, () => eventIcon(id, 'sm'), 'loot big'); } }
    for (let i = this.pings.length - 1; i >= 0; i--) { const p = this.pings[i]; if ((p.t -= dt) <= 0) { this.pings.splice(i, 1); continue; } const x = s.heroes[p.by]; this.mark(3e7 + p.id, p.x, 0.5, p.z, () => playerSign(p.by), 'pinged', `var(--p${x?.color ?? 0})`, true); }
    for (const [id, m] of this.marks) if (m.seen !== this.frame) { m.el.remove(); this.marks.delete(id); }
    this.prompt(me);
  }
  /** a few times a second: which chests lie about, which place is worth an arrow */
  private look(me: SwarmHero): void {
    const s = this.c.s; this.slowT = 0.25; this.chests.length = 0; for (const d of s.drops) if ((d.kind === 'chest' || d.kind === 'goldchest') && this.chests.length < 4) this.chests.push({ id: d.id, x: d.x, z: d.z, gold: d.kind === 'goldchest' });
    this.inside = -1; for (const p of s.shrines) if ((p.kind === 'lamp' || p.kind === 'fountain') && p.state !== 'done' && p.t <= 0 && (p.kind === 'lamp' || me.hp < me.maxHp) && (p.x - me.x) ** 2 + (p.z - me.z) ** 2 < p.r * p.r) this.inside = p.id;
    this.thief = -1; for (const f of s.foes) if (f.flags & FF.THIEF) { this.thief = f.id; break; } this.place = this.stall = null; let best = 70;
    for (const p of s.shrines) { if (p.state === 'done') continue; const d = Math.hypot(p.x - me.x, p.z - me.z); if (p.kind === 'stall') { if (s.event === 'calm' || p.state === 'busy') this.stall = p; } else if (p.kind !== 'secret' && d < best && (p.kind !== 'fountain' || me.hp < me.maxHp * 0.6) && p.t <= 0) { best = d; this.place = p; } }
  }
  private mark(id: number, x: number, y: number, z: number, html: () => string, cls: string, color = '', always = false): void {
    const p = this.c.project(x, y, z), W = this.c.w, H = this.c.h, pad = 46 * this.u, top = 78 * this.u, g0 = 30 * this.u; if (p.on && !always) return; let m = this.marks.get(id);
    if (!m) { const arr = h('i.arr'); m = { el: h('div.edge', null, h('i.disc', { html: html() }), arr), arr, x: NaN, y: 0, seen: 0, off: false, side: 0 }; if (color) m.el.style.setProperty('--pc', color); this.marks.set(id, m); this.root.append(m.el); } m.seen = this.frame; if (m.el.dataset.c !== cls) { m.el.dataset.c = cls; m.el.className = `edge ${cls}${m.off ? ' off' : ''}`; }
    const cx = W / 2, cy = H / 2, dx = p.x - cx, dy = p.y - cy; let ex = p.x, ey = p.y - 30; if (!p.on) { const k = Math.min((cx - pad) / (Math.abs(dx) || 1), (dy < 0 ? cy - top : cy - pad) / (Math.abs(dy) || 1)); ex = cx + dx * k; ey = cy + dy * k; for (let n = 0; n < 3; n++) { const r = this.solid.find((q) => ex > q.left - g0 && ex < q.right + g0 && ey > q.top - g0 && ey < q.bottom + g0); if (!r) break; if (r.left > pad * 3 && r.right < W - pad * 3) ey = r.bottom + g0; else { const side = r.left > cx ? r.left - g0 : r.right + g0, up = r.top > cy ? r.top - g0 : r.bottom + g0; if (Math.abs(up - ey) <= Math.abs(side - ex)) ey = up; else ex = side; } } /* two arrows never lie on top of each other: who was first keeps the place (friends, then bosses) */ const gap = 44 * this.u; let hit = false; for (let n = 0; n < 4; n++) { const o = this.taken.find((v) => Math.abs(v.x - ex) < gap && Math.abs(v.y - ey) < gap); if (!o) break; hit = true; const flat = Math.abs(ey - cy) / cy > Math.abs(ex - cx) / cx; m.side ||= (flat ? ex >= o.x : ey >= o.y) ? 1 : -1; if (flat) ex = o.x + m.side * gap; else ey = o.y + m.side * gap; } if (!hit) m.side = 0; this.taken.push({ x: ex, y: ey }); if (!Number.isNaN(m.x)) { const g = 1 - Math.exp(-14 * this.dt); ex = m.x + (ex - m.x) * g; ey = m.y + (ey - m.y) * g; } m.x = ex; m.y = ey; } else m.x = NaN;
    if (m.off !== !p.on) { m.off = !p.on; m.el.classList.toggle('off', m.off); } move(m.el, `translate(${Math.round(ex)}px, ${Math.round(ey)}px)`); if (!p.on) move(m.arr, `rotate(${Math.round((Math.atan2(dx, -dy) * 180) / Math.PI)}deg) translateY(${cls.includes('big') ? -2.125 : -1.75}rem)`);
  }
  private prompt(me: SwarmHero): void {
    const id = me.near >= 0 ? me.near : this.inside, p = id >= 0 && me.state === 'alive' && this.c.s.phase === 'play' ? this.c.s.shrines.find((y) => y.id === id) : undefined, ok = !!p && p.state !== 'done'; setHidden(this.use, !ok); if (!ok) { this.nearId = -2; return; }
    if (this.nearId !== p.id) { this.nearId = p.id; setHtml(this.useI, shrineIcon(p.kind, 'sm')); setText(this.useT, t(N.hud.use[p.kind])); const free = p.kind === 'lamp' || p.kind === 'fountain'; setHtml(this.useK, free || isTouch(this.c) ? '' : keyCap(this.c, 'interact')); setClass(this.use, 'still', free); }
    setVar(this.use, '--f', q(p.p, 60)); const a = this.c.project(p.x, 3.4, p.z); move(this.use, `translate(${Math.round(Math.max(150, Math.min(this.c.w - 150, a.x)))}px, ${Math.round(Math.max(120, Math.min(this.c.h - 120, a.y)))}px) translate(-50%, -100%)`);
  }
}
export { el };
