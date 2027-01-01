import type { EnemyId, GameState, LevelId } from '@/sim/types';
import type { LevelDef } from '@/levels/types';
import { applyRun, CABINET, DIFFICULTIES, DUST, ENEMIES, HEROES, RULES, TOWERS, advise, isFlyer, masteryLevel, masteryNeed, summarise, unlockedLevels, type Profile, type RunGains, wavesOf } from '@/content';
import { el, h, mmss, replay, setText, t } from '../dom';
import { S } from '../strings';
import { icon, playerSign, towerIcon } from '../icons';
import { thingIcon } from '../icons-things';
import { hasPreview, levelColours, levelEmblem, levelInfo, photo, previewUrl, tint } from '../levels-info';
import { heroPic, heroUrl, pestPic } from '../pictures';
import { logoUrl } from '../logo';
import { button, uiBus, type UiSound } from '../widgets';
import { Screen } from './screen';
import { bestAt, dustLines, lifted, plates, type Plate, type Said, type Sign, type Vars } from './plates';
import { today } from '../store';
import type { UI } from '../ui';

export interface ResultOptions {
  state: GameState; def: LevelDef; localSlots: number[]; online?: boolean; isHost?: boolean; date?: string;
  onNext?(id: LevelId): void; onRetry(): void; onCabinet(): void; onEndless?(): void; onLobby?(): void; onPhoto?(): void;
  /** leave the run and open this page (screens/index.ts). Without it the large plate leads to the map, and for a guest it is no button */ onPage?(page: string): void;
}
const STAR = 'M24 5l5.600 12.100 13.200 1.600-9.800 9 2.600 13L24 34.200 12.400 40.700l2.600-13-9.800-9 13.200-1.600Z', FACET = 'M24 34.200 36.200 40.700 33.600 27.700 43 18.700 29.600 17.100 24 5Z';
const snd = (id: string): void => uiBus.sound(id as UiSound), fmt = (n: number): string => Math.round(n).toLocaleString('nb-NO').replace(/\s/g, '\u00a0');
const say = (x: Said): string => t(x.text, x.vars && Object.fromEntries(Object.entries(x.vars as Vars).map(([k, v]) => [k, typeof v === 'object' ? t(v) : v])));
const signOf = (s: Sign): string => ('hero' in s ? heroPic(s.hero) : 'tower' in s ? towerIcon(s.tower) : icon(s.icon));
/** how many lines of stardust before the rest becomes one: on a phone the plate below them is worth more than the fine print */ const room = (): number => (innerHeight < 560 ? 5 : innerWidth < 620 ? 6 : 9);
/** a Warden's level, and how far into it */
const within = (xp: number): { n: number; f: number } => { let left = xp; for (let i = 1, n = masteryLevel(xp); i < n; i++) left -= masteryNeed(i); const n = masteryLevel(xp); return { n, f: n >= 20 ? 1 : Math.min(1, left / masteryNeed(n)) }; };

/**
 * How it went, over the last picture of the island: one sentence and three stars to the left, and to the right what there is to take home. What comes to the right comes once and in order, in about four seconds;
 * any key or click has it all there at once. After somebody's very first run there is only the sentence, the stars, the stardust and one thing to do.
 */
export class ResultScreen extends Screen {
  readonly gains: RunGains; private won: boolean; private before: Profile; private first: boolean; private count = 0;
  /** what is still to come, by the clock of the page */ private plan: { at: number; f: () => void }[] = []; private clock = 0; private late = -1e9; private bar: { from: number; to: number; at: number } | null = null; private offKey: () => void;
  private sum!: HTMLElement; private wallet!: HTMLElement; private fill!: HTMLElement; private lvl!: HTMLElement; private shown = 0; private open = false; private allLines = false; private readonly cleared: number;
  constructor(ui: UI, private o: ResultOptions) {
    super(ui, 'result'); tint(o.def.id); if (!document.querySelector('#stage canvas')) photo(this.root, o.def.id); const r = summarise(o.state, o.localSlots[0], o.state.mode === 'daily' ? o.date ?? today() : o.date); this.before = ui.store.profile; this.first = this.before.runs === 0; const { profile, gains } = applyRun(this.before, r); this.gains = gains; this.won = r.won; this.cleared = wavesOf(r); ui.store.setProfile(profile); this.root.classList.add(r.won ? 'won' : 'lost'); this.root.classList.toggle('first', this.first);
    const key = (): void => { if (this.plan.length) { this.skip(); this.late = performance.now(); } }, down = (): void => this.skip(), walk = (): void => { if (ui.root.classList.contains('v-nav')) key(); };
    addEventListener('keydown', key, true); this.root.addEventListener('pointerdown', down, true); this.root.addEventListener('focusin', walk); this.offKey = () => removeEventListener('keydown', key, true);
  }
  protected onDispose(): void { this.offKey(); }
  /** a press that was only meant to hurry things along does not also leave the page */
  private press(f: () => void): () => void { return () => { if (this.ui.root.classList.contains('v-nav') && (this.plan.length || performance.now() - this.late < 260)) { this.skip(); return; } f(); }; }
  private go(f: () => void): void { this.close(); f(); }

  protected build(): void {
    const { state: s, def, online, isHost } = this.o, R = S.result, g = this.gains, endless = s.mode === 'endless', again = this.count++ > 0, calm = again || this.ui.calm; this.root.classList.toggle('still', calm); this.plan = []; this.clock = 0; this.bar = null;
    const bite = (Object.entries(s.stats.lampBy ?? {}) as [EnemyId, number][]).sort((a, b) => b[1] - a[1])[0]?.[0], help = this.won || endless || this.first ? [] : advise(s, this.before, def).slice(0, 2);
    const title = endless && !this.won ? t(R.endlessOver, { n: s.wave }) : t(this.won ? R.victory : R.defeat), sub = this.won ? (s.stars === 3 || s.mode !== 'campaign' ? t(!s.stats.lampDmg ? R.untouched : R.notes[Math.max(0, 3 - s.stars)] ?? R.notes[2]) : '') : endless ? '' : t(bite && !help.length && !this.first ? R.defeatBy : R.defeatSub, { n: s.wave, m: s.waves, name: bite ? t(ENEMIES[bite].plural) : '' });
    const people = s.heroes.filter((x) => x.kills + x.damage + x.coins > 0 || x.state !== 'gone'), best = bestAt(people), up = lifted(g), next = CABINET[CABINET.indexOf(def.id) + 1], canNext = this.won && !!next && unlockedLevels(this.ui.store.profile).includes(next) && !!this.o.onNext && s.mode === 'campaign', starry = s.mode === 'campaign' && this.won;
    const flown = (Object.entries(s.stats.byType) as [EnemyId, number][]).reduce((n, [e, k]) => n + (isFlyer(e) ? k : 0), 0), stat = (ic: string, l: string, v: string | number, of?: number): HTMLElement => h('div', null, el(ic), h('dt', null, l), h('dd.num', null, v, of !== undefined ? h('small', null, `/${of}`) : null));

    // ---- what to press ----
    const act = (k: string, label: string | null, b: Parameters<typeof button>[1] & object): HTMLButtonElement => { const e = button(label, { ...b, on: b.on ? this.press(b.on) : undefined }); e.dataset.k = k; return e; };
    const btns = online && !isHost ? [h('p.waith', null, t(R.waitHost)), act('leave', t(S.lobby.leave), { back: true, on: () => this.go(this.o.onCabinet) })] : [
      canNext ? act('next', `${t(R.next)}: ${t(levelInfo(next).name)}`, { kind: 'brass', size: 'big', auto: true, on: () => this.go(() => this.o.onNext!(next)) }) : act('again', t(this.won || endless ? R.again : R.retry), { kind: 'brass', size: 'big', icon: this.won || endless ? 'reroll' : 'flame', auto: true, on: () => this.go(this.o.onRetry) }),
      canNext ? act('again', t(R.again), { icon: 'reroll', on: () => this.go(this.o.onRetry) }) : null,
      this.won && this.o.onEndless ? act('endless', t(R.endless), { icon: 'infinity', on: () => this.go(this.o.onEndless!) }) : null,
      this.o.onPhoto ? act('photo', null, { icon: 'camera', title: t(R.photo), on: () => this.go(this.o.onPhoto!) }) : null,
      online && this.o.onLobby ? act('lobby', t(R.lobby), { back: true, icon: 'people', on: () => this.go(this.o.onLobby!) }) : act('map', t(R.cabinet), { back: true, icon: 'cabinet', on: () => this.go(this.o.onCabinet) })];
    const share = act('share', null, { icon: 'save', title: t(R.share), on: () => { void this.poster().then((b) => { if (!b) return; const a = h<HTMLAnchorElement>('a'); a.href = URL.createObjectURL(b); a.download = `skyhearth-${def.id}-${s.wave}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); share.title = t(R.shared); share.classList.add('did'); }); } });

    // ---- to the right: what there is to take home ----
    const lines = dustLines(g, this.cleared), most = room(), few = lines.length > most && !this.allLines ? most - 1 : lines.length, list = h('ul', null, lines.slice(0, few).map((x) => h('li.hush', { class: x.once ? 'once' : '' }, h('span', null, say(x)), h('b.num', null, x.n > 0 ? `+${x.n}` : `−${-x.n}`)))), rest = few < lines.length ? h('li.hush.rest', null, h('button', { 'data-k': 'lines', 'data-snd': 'open', on: { click: this.press(() => { this.allLines = true; this.rebuild(); }) } }, t(R.dust.rest, { n: lines.length - few }))) : null; if (rest) list.append(rest);
    this.sum = h('b.num', null, '0'); this.wallet = h('span.num', null, fmt(this.before.dust)); this.shown = 0;
    const W = this.ui.store.profile, xp = g.xp, now = within(xp.after), rose = now.n > within(xp.before).n, k = rose ? now.n : now.n + 1, word = now.n >= 20 ? t(R.warden.top) : k % 4 === 0 ? t(rose ? R.warden.talent : R.warden.nextTalent, { n: k }) : k % 2 ? t(rose ? R.warden.dust : R.warden.nextDust, { n: k, d: DUST.level }) : t(R.warden.level, { n: k });
    this.fill = h('i'); this.lvl = h('b.num', null, h('span')); const ward = this.first ? null : h('section.gward.hush', null, h('span.gface', null, h('span.mc', { html: heroPic(xp.hero) }), this.lvl), h('div', null, h('b', null, t(HEROES[xp.hero].name)), h('span.gbar', null, this.fill), h('small', { class: rose ? 'rose' : '' }, word)));
    const all = plates(this.before, W, g), list1 = all.length ? all : [{ page: 'map', over: R.step.calmOver, sign: { icon: 'cabinet' }, text: R.step.calm, about: '' } as Plate], more = this.first ? [] : list1.slice(1), onPage = this.o.onPage ?? (online ? undefined : () => this.o.onCabinet());
    const plate = (x: Plate, key: string, cls: string): HTMLElement => h(onPage ? `button.${cls}` : `div.${cls}`, onPage ? { 'data-k': key, 'data-about': x.about, 'data-snd': 'open', on: { click: this.press(() => this.go(() => onPage(x.page))) } } : { 'data-k': key, 'data-about': x.about }, h('span.gsign', { html: signOf(x.sign) }), h('span.gtext', null, h('small', null, t(x.over)), h('b', null, say(x)), x.p !== undefined ? h('span.gbar', null, h('i', { style: { '--p': x.p } })) : x.cost ? h('em.num', null, el(thingIcon('dust', 'sm', 'stars')), x.cost) : null), onPage ? el(icon('next', 'sm gto')) : null);
    const fold = h('div.gmores', { hidden: !this.open }, more.map((x, i) => plate(x, `step-${i + 1}`, 'gsmall'))), moreB = more.length ? h('button.gmore.hush', { 'data-k': 'more', 'data-snd': 'switch', 'aria-expanded': String(this.open), on: { click: this.press(() => { this.open = !this.open; fold.hidden = !this.open; moreB!.setAttribute('aria-expanded', String(this.open)); if (this.open) fold.scrollIntoView({ block: 'nearest', behavior: this.ui.calm ? 'auto' : 'smooth' }); }) } }, h('span', null, t(R.step.more)), h('b.num', null, more.length), el(icon('chevDown', 'sm'))) : null;
    const step = plate(list1[0], 'step', 'gstep.hush');

    this.root.append(h('i.rpic'), h('i.rband'), h('div.wallet', { 'aria-label': t(S.wallet.dust, { n: W.dust }) }, el(thingIcon('dust', '', 'stars')), this.wallet), h('div.scroll.rwrap', null, h('div.report', null,
      h('header.rhead', null, h('p.rwhere', null, el(levelEmblem(def.id)), h('b', null, t(levelInfo(def.id).name)), h('span', null, `${t(DIFFICULTIES[s.difficulty].name)}${s.mode === 'daily' ? ` · ${t(this.o.date?.includes('W') ? S.menu.weekly : S.menu.daily)}` : endless ? ` · ${t(S.cabinet.endless)}` : ''}`), g.record ? h('em.rec', null, t(R.record)) : null), h('h1', null, title), sub ? h('p.rnote.latin', null, sub) : null),
      starry ? h('div.rstars', { role: 'img', 'aria-label': t(S.common.starsN, { n: s.stars }) }, [0, 1, 2].map((i) => h('span', { class: i < s.stars ? 'got' : '', style: { '--i': i, '--rot': `${[-9, 4, 11][i]}deg` }, html: `<svg viewBox="0 0 48 48"><path class="sbk" d="${STAR}"/><path class="sst" d="${STAR}"/>${i < s.stars ? `<path class="ssh" d="${FACET}"/>` : ''}</svg>` }, h('i.ring')))) : null,
      starry && s.stars < 3 ? h('p.rwhy', null, t(s.stars === 2 ? R.starThree : R.starTwo, { n: Math.floor(s.lampHp), m: Math.round(s.lampMaxHp), k: Math.ceil(s.lampMaxHp * RULES.star2) })) : null,
      this.won && !endless ? h('p.rchest', null, el(thingIcon('chest')), h('span', null, t(R.chestHome))) : null,
      this.first ? null : h('dl.rstats', null, stat(icon('wave'), t(R.waves), s.wave, endless ? undefined : s.waves), stat(icon('skull'), t(R.kills), fmt(s.stats.kills)), stat(thingIcon('wing'), t(R.flyers), fmt(flown)), stat(icon('hammer'), t(R.built), s.stats.built), stat(thingIcon('hearth1'), t(R.lamp), Math.max(0, Math.ceil(s.lampHp)), Math.round(s.lampMaxHp)), stat(icon('hourglass'), t(R.time), mmss(s.stats.time))),
      people.length > 1 && !this.first ? h('ul.rteam', { 'aria-label': t(R.team) }, people.map((x) => h('li', { style: { '--pc': `var(--p${x.color})` } }, h('span.mc', { html: heroPic(x.hero) }), h('b', null, el(playerSign(x.id)), x.name || t(HEROES[x.hero].name)), h('span', null, t(R.best[best.get(x.id)!]))))) : null,
      up ? h('p.rlift', null, el(levelEmblem(up)), h('span', null, t(R.step.level, { name: t(levelInfo(up).name) }))) : null,
      help.length ? h('section.radvice', null, h('h2', null, t(R.advice)), h('ul', null, help.map((a, i) => h('li', { style: { '--i': i } }, h('span', { html: a.tower ? towerIcon(a.tower) : a.enemy ? pestPic(a.enemy) : a.hero ? heroPic(a.hero) : icon('pin') }), h('p', null, t(a.text)))))) : null),
      h('aside.gains', null, h('section.gdust', null, h('header', null, h('h2', null, t(R.dust.title)), h('span.gsum', null, el(thingIcon('dust', '', 'stars')), this.sum)), lines.length ? list : h('p', null, t(R.dust.none))), ward, h('h2.gnow.hush', null, t(R.step.title)), step, moreB, fold)),
      h('div.foot', null, btns, share));

    // ---- in which order it comes ----
    const show = (e: Element | null, quiet = false): void => { if (!e) return; e.classList.remove('hush'); if (!quiet) e.classList.add('in'); }, hushed = [...this.root.querySelectorAll('.hush')], end = (): void => { this.shown = g.dustSum; setText(this.sum, fmt(g.dustSum)); setText(this.wallet, fmt(W.dust)); };
    this.draw(xp.before); if (calm) { for (const e of hushed) show(e, true); end(); this.draw(xp.after); return; }
    let at = 0.25; const then = (wait: number, f: () => void): void => { at += wait; this.plan.push({ at, f }); }; if (starry) { for (let i = 0; i < s.stars; i++) then(i ? 0.3 : 0.25, () => snd('stamp')); at += 0.2; }
    [...list.children].forEach((e, i) => then(0.18, () => { show(e); const n = i < few ? lines[i].n : lines.slice(few).reduce((a, x) => a + x.n, 0); this.shown += n; setText(this.sum, fmt(this.shown)); snd('dust_tick'); }));
    if (lines.length) { then(0.3, () => { end(); setText(this.wallet, fmt(this.before.dust)); replay(this.sum.parentElement!, 'full'); snd('dust_sum'); this.fly(); }); then(0.55, () => { setText(this.wallet, fmt(W.dust)); replay(this.wallet.parentElement!, 'full'); }); }
    if (ward) { then(lines.length ? 0 : 0.3, () => { show(ward); this.bar = { from: xp.before, to: xp.after, at: this.clock + 0.2 }; }); at += 0.95; }
    then(0.25, () => { show(this.root.querySelector('.gnow')); show(step); snd('open'); }); then(0.2, () => show(moreB));
  }
  /** The Warden's bar at so much experience. */
  private draw(xp: number): void { const x = within(xp), was = this.lvl.firstElementChild!.textContent; this.fill.style.setProperty('--p', String(x.f)); setText(this.lvl.firstElementChild!, x.n); if (was && was !== String(x.n) && !this.root.classList.contains('still')) { replay(this.lvl, 'flip'); snd('level_up'); } }
  override tick(dt: number): void {
    this.clock += Math.min(dt, 0.1); while (this.plan.length && this.plan[0].at <= this.clock) this.plan.shift()!.f();
    if (this.bar) { const p = Math.min(1, Math.max(0, (this.clock - this.bar.at) / 0.9)), e = 1 - (1 - p) ** 2; this.draw(this.bar.from + (this.bar.to - this.bar.from) * e); if (p >= 1) this.bar = null; }
  }
  /** All of it, now. */
  private skip(): void { if (!this.plan.length && !this.bar) return; const rest = this.plan; this.plan = []; this.root.classList.add('still'); const was = uiBus.sound; uiBus.sound = () => { /* not all at once */ }; for (const x of rest) x.f(); uiBus.sound = was; if (rest.length) snd('dust_sum'); this.bar = null; this.draw(this.gains.xp.after); }
  /** The dust goes from the sum to the purse. */
  private fly(): void {
    const a = this.sum.getBoundingClientRect(), b = this.wallet.getBoundingClientRect(); if (this.root.classList.contains('still') || !a.width || !this.root.animate) return;
    for (let i = 0; i < 9; i++) { const e = h('i.mote'); this.root.append(e); const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2, side = (i % 2 ? 1 : -1) * (20 + i * 9); e.animate([{ transform: `translate(${x0}px, ${y0}px) scale(.3) rotate(0)`, opacity: 0 }, { transform: `translate(${x0 + side}px, ${(y0 * 2 + y1) / 3}px) scale(1.15) rotate(90deg)`, opacity: 1, offset: 0.4 }, { transform: `translate(${x1}px, ${y1}px) scale(.45) rotate(220deg)`, opacity: 0.9 }], { duration: 480, delay: i * 26, easing: 'cubic-bezier(.4, 0, .5, 1)', fill: 'both' }).onfinish = () => e.remove(); }
  }

  /** The poster as a file, 1600 × 900: the island, the name of the game's night, the stars, wave and time, and who stood there. */
  private async poster(): Promise<Blob | null> {
    const { state: s, def } = this.o, W = 1600, H = 900, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!, [lv, lv2] = levelColours(def.id), R = S.result, load = async (u: string): Promise<HTMLImageElement | null> => { const i = new Image(); i.src = u; try { await i.decode(); return i; } catch { return null; } };
    const poly = (col: string, ...p: [number, number][]): void => { g.fillStyle = col; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); }, D = (px: number): void => { g.font = `400 ${px}px "Dela Gothic One", "Arial Black", sans-serif`; }, word = (x: string, px: number, max: number): number => { let n = px; D(n); while (n > 40 && g.measureText(x).width > max) D((n -= 4)); return n; };
    // the island fills it. Lost ones lie under cloud, with one star
    g.fillStyle = lv2; g.fillRect(0, 0, W, H); const pic = (await hasPreview(def.id)) ? await load(previewUrl(def.id)) : null; if (pic) { const k = Math.max(W / pic.width, H / pic.height); g.drawImage(pic, (W - pic.width * k) / 2, (H - pic.height * k) / 2, pic.width * k, pic.height * k); }
    if (!this.won && s.mode !== 'endless') { g.fillStyle = 'rgba(23,34,79,.72)'; g.fillRect(0, 0, W, H); g.fillStyle = '#fffdf6'; g.save(); g.translate(1240, 250); g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 11 : 64, a = (i * Math.PI) / 4; g.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } g.fill(); g.restore(); }
    const fade = g.createLinearGradient(0, 430, 0, H); fade.addColorStop(0, 'rgba(12,19,48,0)'); fade.addColorStop(0.55, 'rgba(12,19,48,.72)'); fade.addColorStop(1, 'rgba(12,19,48,.96)'); g.fillStyle = fade; g.fillRect(0, 430, W, H - 430);
    // the faces, on a band that leans
    const team = s.heroes.filter((q) => q.state !== 'gone'), faces = await Promise.all(team.map(async (q) => { const u = heroUrl(q.hero); return { i: u ? await load(u) : null, c: getComputedStyle(this.root).getPropertyValue(`--p${q.color}`).trim() || '#fff' }; })), bw = 190, lean = 46, x0 = W - 84 - faces.length * bw;
    faces.forEach(({ i, c: col }, n) => { const x = x0 + n * bw, y = 470, q: [number, number][] = [[x + lean, y], [x + bw - 14 + lean, y], [x + bw - 14, y + 214], [x, y + 214]]; poly('#0c1330', ...q.map(([a, b], j) => [a + (j === 0 || j === 3 ? -7 : 7), b + (j < 2 ? -7 : 7)] as [number, number])); poly(col, ...q); if (!i) return; g.save(); g.beginPath(); q.forEach(([a, b], j) => (j ? g.lineTo(a, b) : g.moveTo(a, b))); g.clip(); g.drawImage(i, x - 8, y - 2, 218, 218); g.restore(); });
    g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; const name = t(levelInfo(def.id).name), px = word(name, 104, faces.length > 2 ? 760 : 940); g.save(); g.transform(1, 0, -0.16, 1, 0, 0); g.lineWidth = 18; g.strokeStyle = '#0c1330'; g.strokeText(name, 84 + 0.16 * 660, 660); g.fillStyle = '#fffdf6'; D(px); g.fillText(name, 84 + 0.16 * 660, 660); g.restore();
    const line = this.won ? t(R.victory) : s.mode === 'endless' ? t(R.endlessOver, { n: s.wave }) : t(R.defeat); g.font = '400 34px "Kaisei Tokumin", Georgia, serif'; g.lineWidth = 8; g.strokeStyle = '#0c1330'; g.strokeText(line, 88, 716); g.fillStyle = '#c3cdf2'; g.fillText(line, 88, 716);
    let x = 84; if (s.mode === 'campaign' && this.won) for (let i = 0; i < 3; i++, x += 104) { g.save(); g.translate(x, 742); g.scale(2, 2); const p = new Path2D(STAR); g.lineWidth = 6; g.strokeStyle = '#0c1330'; g.stroke(p); g.fillStyle = i < s.stars ? '#ffc93c' : '#33448c'; g.fill(p); if (i < s.stars) { g.fillStyle = '#f0a01e'; g.fill(new Path2D(FACET)); } g.restore(); }
    if (x > 84) x += 28; for (const [k, v] of [[t(R.waves), s.mode === 'endless' ? String(s.wave) : `${s.wave}/${s.waves}`], [t(R.time), mmss(s.stats.time)]]) { g.fillStyle = '#c3cdf2'; g.font = '700 26px "M PLUS 1 Variable", Arial, sans-serif'; g.fillText(k, x, 774); D(52); g.fillStyle = '#ffc93c'; g.fillText(v, x, 828); x += Math.max(g.measureText(v).width, 90) + 52; }
    const lg = await load(logoUrl(1056)); if (lg) g.drawImage(lg, W - 420 - 56, H - 56 - 117, 420, 117); return new Promise((r) => c.toBlob((b) => r(b), 'image/png'));
  }
}
