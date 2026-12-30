import { HERO_IDS, type EnemyId, type GameState, type LevelId } from '@/sim/types';
import type { L } from '@/core/i18n';
import type { LevelDef } from '@/levels/types';
import { ACHIEVEMENTS, CABINET, DIFFICULTIES, ENEMIES, HEROES, RULES, TOWERS, applyRun, summarise, unlockedLevels, type RunGains } from '@/content';
import { el, h, mmss, t } from '../dom';
import { S } from '../strings';
import { icon, playerSign, towerIcon } from '../icons';
import { thingIcon } from '../icons-things';
import { pestArt } from '../pests-art';
import { hasPreview, levelColours, levelEmblem, levelInfo, previewUrl, tint } from '../levels-info';
import { heroPic, heroUrl } from '../pictures';
import { logoUrl } from '../logo';
import { button, uiBus } from '../widgets';
import { Screen } from './screen';
import { today } from '../store';
import type { UI } from '../ui';

export interface ResultOptions {
  state: GameState; def: LevelDef; localSlots: number[]; online?: boolean; isHost?: boolean; date?: string;
  onNext?(id: LevelId): void; onRetry(): void; onCabinet(): void; onEndless?(): void; onLobby?(): void; onPhoto?(): void;
}
const STAR = 'M24 5l5.600 12.100 13.200 1.600-9.800 9 2.600 13L24 34.200 12.400 40.700l2.600-13-9.800-9 13.200-1.600Z';
/** The report as a poster: the diorama, one large sentence, three stars, and what has been added to the collection. */
export class ResultScreen extends Screen {
  readonly gains: RunGains; private won: boolean; private count = 0;
  constructor(ui: UI, private o: ResultOptions) {
    super(ui, 'result'); tint(o.def.id); void hasPreview(o.def.id).then((ok) => { if (ok) { this.root.style.setProperty('--pic', `url("${previewUrl(o.def.id)}")`); this.root.classList.add('photo'); } }); const r = summarise(o.state, o.localSlots[0], o.state.mode === 'daily' ? o.date ?? today() : o.date); const { profile, gains } = applyRun(ui.store.profile, r); this.gains = gains; this.won = r.won; ui.store.setProfile(profile); this.root.classList.add(r.won ? 'won' : 'lost');
  }
  protected build(): void {
    const { state: s, def, online, isHost } = this.o; const R = S.result; const endless = s.mode === 'endless'; const g = this.gains; const calm = this.count++ > 0 || this.ui.calm; this.root.classList.toggle('still', calm);
    const people = s.heroes.filter((x) => x.kills + x.damage + x.coins > 0 || x.state !== 'gone');
    const stat = (l: string, v: string | number): HTMLElement => h('div', null, h('dt', null, l), h('dd.num', null, v)); const fmt = (n: number): string => Math.round(n).toLocaleString('nb-NO').replace(/\s/g, '\u202f');
    const bite = (Object.entries(s.stats.lampBy ?? {}) as [EnemyId, number][]).sort((a, b) => b[1] - a[1])[0]?.[0]; const tips = this.tips(bite);
    const title = endless ? t(R.endlessOver, { n: s.wave }) : t(this.won ? R.victory : R.defeat); const sub = this.won ? t(s.stars === 3 && !s.stats.lampDmg ? R.untouched : R.notes[Math.max(0, 3 - s.stars)] ?? R.notes[2]) : endless ? '' : t(bite ? R.defeatBy : R.defeatSub, { n: s.wave, m: s.waves, name: bite ? t(ENEMIES[bite].plural) : '' });
    const news: [string, string][] = [...g.levels.map((id) => [levelEmblem(id), t(R.newLevel, { name: t(levelInfo(id).name) })] as [string, string]), ...g.towers.map((x) => [towerIcon(x), t(R.newTower, { name: t(TOWERS[x].name) })] as [string, string]), ...g.heroes.map((x) => [heroPic(x), t(R.newHero, { name: t(HEROES[x].name) })] as [string, string]), ...(g.endless ? [[icon('infinity'), t(R.newEndless)] as [string, string]] : []), ...g.pinned.map((x) => [pestArt(x), t(R.newPin, { name: t(ENEMIES[x].name) })] as [string, string]), ...g.achievements.map((id) => { const a = ACHIEVEMENTS.find((q) => q.id === id)!; return [thingIcon(a.icon), `${t(a.name)}. ${t(a.desc)}`] as [string, string]; })];
    const next = CABINET[CABINET.indexOf(def.id) + 1]; const canNext = this.won && !!next && unlockedLevels(this.ui.store.profile).includes(next) && !!this.o.onNext && s.mode === 'campaign';
    const guest = online && !isHost;
    const btns = guest ? [h('p.waith', null, t(R.waitHost)), button(t(S.lobby.leave), { back: true, on: () => this.go(this.o.onCabinet) })] : [
      canNext ? button(`${t(R.next)}: ${t(levelInfo(next).name)}`, { kind: 'brass', size: 'big', auto: true, on: () => this.go(() => this.o.onNext!(next)) }) : button(t(this.won ? R.again : R.retry), { kind: 'brass', size: 'big', icon: this.won ? 'reroll' : 'flame', auto: true, on: () => this.go(this.o.onRetry) }),
      canNext ? button(t(R.again), { icon: 'reroll', on: () => this.go(this.o.onRetry) }) : null,
      this.won && this.o.onEndless ? button(t(R.endless), { icon: 'infinity', on: () => this.go(this.o.onEndless!) }) : null,
      this.o.onPhoto ? button(null, { icon: 'camera', title: t(R.photo), on: () => this.go(this.o.onPhoto!) }) : null,
      online && this.o.onLobby ? button(t(R.lobby), { back: true, icon: 'people', on: () => this.go(this.o.onLobby!) }) : button(t(R.cabinet), { back: true, icon: 'cabinet', on: () => this.go(this.o.onCabinet) })];
    const share = button(null, { icon: 'save', title: t(R.share), on: () => { void this.poster(title, sub).then((b) => { if (!b) return; const a = h<HTMLAnchorElement>('a'); a.href = URL.createObjectURL(b); a.download = `vitrine-${def.id}-${s.wave}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); share.title = t(R.shared); share.classList.add('did'); }); } }); share.dataset.k = 'share';
    this.root.append(h('i.rpic'), h('i.rband'), h('i.rdots'), h('div.scroll.rwrap', null, h('div.report', null,
      h('header.rhead', null, h('p.rwhere', null, h('b', null, t(def.name)), h('span', null, `${t(DIFFICULTIES[s.difficulty].name)}${s.mode === 'daily' ? ` · ${t(S.menu.daily)}` : ''}`)), h('h1', null, title), sub ? h('p.rnote.latin', null, sub) : null),
      s.mode === 'campaign' && this.won ? h('div.rstars', { role: 'img', 'aria-label': t(S.common.starsN, { n: s.stars }) }, [0, 1, 2].map((i) => h('span', { class: i < s.stars ? 'got' : '', style: { '--i': i, '--rot': `${[-9, 4, 11][i]}deg` }, html: `<svg viewBox="0 0 48 48"><path class="bk" d="${STAR}"/><path class="st" d="${STAR}"/>${i < s.stars ? `<path class="sh" d="M24 34.200 36.200 40.700 33.600 27.700 43 18.700 29.600 17.100 24 5Z"/>` : ''}</svg>` }))) : null,
      s.mode === 'campaign' && this.won && s.stars < 3 ? h('p.rwhy', null, t(s.stars === 2 ? R.starThree : R.starTwo, { n: Math.floor(s.lampHp), m: Math.round(s.lampMaxHp), k: Math.ceil(s.lampMaxHp * RULES.star2) })) : null,
      h('dl.rstats', null, endless ? stat(t(R.survived), t(S.common.waveN, { n: s.wave })) : null, h('div.main', null, h('dt', null, t(R.score)), h('dd.num', null, fmt(s.score), g.record ? h('em.rec', null, t(R.record)) : null)), stat(t(R.time), mmss(s.stats.time)), stat(t(R.kills), fmt(s.stats.kills)), stat(t(R.built), s.stats.built)),
      people.length > 1 ? h('ul.rteam', { 'aria-label': t(R.team) }, people.map((x) => h('li', { style: { '--pc': `var(--p${x.color})` } }, h('span.mc', { html: heroPic(x.hero) }), h('b', null, el(playerSign(x.id)), x.name || t(HEROES[x.hero].name)), h('span', null, `${fmt(x.kills)} ${t(R.kills).toLowerCase()} · ${fmt(x.damage)} ${t(R.damage).toLowerCase()}${x.freed ? ` · ${t(R.freed).toLowerCase()} ${x.freed}` : ''}`)))) : null,
      !this.won && !endless ? h('p.rtip', null, h('b', null, `${t(R.tip)}: `), t(tips[(Math.abs(s.seed) + s.stats.kills) % tips.length])) : null),
      news.length ? h('aside.gains', null, h('h2', null, t(R.unlocked)), h('ul', null, news.slice(0, 6).map(([ic, x], i) => h('li', { style: { '--i': i } }, h('span', { html: ic }), h('p', null, x))))) : null),
      h('div.foot', null, btns, share));
    if (!calm && this.won && s.mode === 'campaign') for (let i = 0; i < s.stars; i++) setTimeout(() => { if (this.alive) uiBus.sound('stamp'); }, 300 + i * 160);
  }
  /** What would have helped: against what got through, and only with what this player has. */
  private tips(bite?: EnemyId): readonly L[] {
    const { state: s, def } = this.o, T = S.result.tips, d = bite && ENEMIES[bite]; if (d?.tags.includes('air')) return [T.moths]; if (d && d.armour >= 5 && s.unlocked.includes('lavender')) return [T.armour];
    return [T.steady, T.bend, T.three, T.early, ...(s.unlocked.includes('moneybox') ? [T.money] : []), ...(def.mechs.some((m) => m.kind === 'interact') ? [T.mech] : [])];
  }
  /** The poster as a file, 1600 × 900: the picture of the diorama, the sentence, the stars and three numbers. */
  private async poster(title: string, sub: string): Promise<Blob | null> {
    const { state: s, def } = this.o, W = 1600, H = 900, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!, [lv, lv2] = levelColours(def.id), R = S.result; const P = (col: string, ...p: [number, number][]): void => { g.fillStyle = col; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };
    g.fillStyle = lv2; g.fillRect(0, 0, W, H); if (await hasPreview(def.id)) { const i = new Image(); i.src = previewUrl(def.id); try { await i.decode(); const k = Math.max(W / i.width, H / i.height); g.drawImage(i, (W - i.width * k) / 2 + 240, (H - i.height * k) / 2, i.width * k, i.height * k); } catch { /* the colour will do */ } }
    P(lv, [0, 0], [1010, 0], [780, H], [0, H]); P('#0c1330', [0, 0], [975, 0], [745, H], [0, H]); g.fillStyle = lv; for (let y = 0; y < 14; y++) for (let x = 0; x < 40; x++) { const r = 7.5 - y * 0.55; if (r > 0.5) { g.beginPath(); g.arc(x * 24 + (y % 2) * 12, H - y * 13, r, 0, 7); if (x * 24 < 740 + y * 3) g.fill(); } }
    g.textBaseline = 'alphabetic'; const D = (px: number): void => { g.font = `400 ${px}px "Dela Gothic One", "Arial Black", sans-serif`; }, fit = (x: string, px: number, max: number): string[] => { D(px); const out: string[] = []; let l = ''; for (const w of x.split(' ')) { const n = l ? `${l} ${w}` : w; if (g.measureText(n).width > max && l) { out.push(l); l = w; } else l = n; } return [...out, l]; };
    g.fillStyle = lv; D(34); g.fillText(t(def.name), 80, 130); g.fillStyle = '#fffdf6'; let y = 230; for (const l of fit(title, 82, 700)) { D(82); g.fillText(l, 76, y); y += 90; } g.font = '400 28px "Kaisei Tokumin", Georgia, serif'; g.fillStyle = '#c3cdf2'; if (sub) g.fillText(sub, 80, y - 26, 660);
    if (s.mode === 'campaign' && this.won) for (let i = 0; i < 3; i++) { g.save(); g.translate(80 + i * 158, y + 12); g.scale(3.1, 3.1); const p = new Path2D(STAR); g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#fffdf6'; g.stroke(p); g.fillStyle = i < s.stars ? '#ffc93c' : '#26357a'; g.fill(p); if (i < s.stars) { g.clip(p); g.fillStyle = '#f0a01e'; g.fill(new Path2D('M24 34.200 36.200 40.700 33.600 27.700 43 18.700 29.600 17.100 24 5Z')); } g.restore(); }
    // who stood at the table, on the seam between the words and the picture
    const pics = (await Promise.all(s.heroes.filter((q) => q.state !== 'gone').map(async (q) => { const u = heroUrl(q.hero); if (!u) return null; const i = new Image(); i.src = u; try { await i.decode(); } catch { return null; } return { i, c: getComputedStyle(this.root).getPropertyValue(`--p${q.color}`).trim() || '#fff' }; }))).filter((q) => q !== null), R0 = pics.length > 1 ? 74 : 128;
    pics.forEach(({ i, c: col }, k) => { const cy = (pics.length > 1 ? 330 : 420) + k * 158, cx = 992 - cy * (230 / 900); g.save(); g.beginPath(); g.arc(cx, cy, R0, 0, 7); g.fillStyle = '#fffdf6'; g.fill(); g.beginPath(); g.arc(cx, cy, R0 - 8, 0, 7); g.fillStyle = col; g.fill(); g.clip(); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.arc(cx, cy, R0 - 18, 0, 7); g.fill(); g.drawImage(i, cx - R0, cy - R0 * 0.98, R0 * 2, R0 * 2); g.restore(); });
    const st: [string, string][] = [[t(R.score), Math.round(s.score).toLocaleString('nb-NO')], [t(R.time), mmss(s.stats.time)], [t(R.kills), String(s.stats.kills)]]; let x = 80; for (const [k, v] of st) { g.fillStyle = '#c3cdf2'; g.font = '700 24px "M PLUS 1 Variable", Arial, sans-serif'; g.fillText(k, x, 700); g.fillStyle = '#ffc93c'; D(48); g.fillText(v, x, 754); x += Math.max(g.measureText(v).width, 120) + 50; }
    const lg = new Image(); lg.src = logoUrl(1056); try { await lg.decode(); g.drawImage(lg, W - 400, H - 128, 360, 100); } catch { /* the picture speaks for itself */ } return new Promise((r) => c.toBlob((b) => r(b), 'image/png'));
  }
  private go(f: () => void): void { this.close(); f(); }
}
