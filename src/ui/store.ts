/** Everything that survives a reload: versioned, tolerant of missing storage, exportable as a short text. */
import { CABINET, DIFFICULTIES, emptyProfile, HEROES, mergeMax, migrateProfile, type LevelRecord, type Profile } from '@/content';
import { QUALITY, type QualityName } from '@/render/quality';
import { clamp } from '@/core/math';
import { PLAYER_COLORS } from '@/core/palette';
import type { Difficulty, HeroId, LevelId } from '@/sim/types';
import type { Binds, Scheme } from '@/core/input';
import { emptySwarm, migrateSwarm, type SwarmProfile } from '@/swarm/content/profile';
import { mendSettings } from './settings-save';

export interface Settings {
  quality: 'auto' | QualityName;
  master: number; music: number; sfx: number; ambience: number;   // 0..1
  damageNumbers: boolean; shake: number /* 0..1 */; rumble: boolean;
  /** 'auto' follows prefers-reduced-motion */ calm: 'auto' | 'on' | 'off';
  uiScale: number;                 // 0.85..1.3
  pour: 'hold' | 'tap';            // tap = pay at once
  clickMove: boolean; invertCam: boolean; hints: boolean; showFps: boolean; /** the picture strip when you use your great ability */ cutin: boolean;
  /** the weapon fires by itself, per kind of hand on the game */ autoAttack: { kbm: boolean; pad: boolean; touch: boolean };
  /** hold an ability to see where it lands, or cast it on the press */ castMode: 'show' | 'now'; assist: 'off' | 'light' | 'strong';
  camLean: boolean; /** you and the monster stand still for a blink in a heavy hit */ hitPause: boolean; /** the name of a reaction over the one it happened to */ words: boolean;
  /** between waves; takes over from `clickMove` */ clickWalk: boolean; /** right thumb walks, left thumb attacks */ touchSwap: boolean;
  /** the ways of what flies, over the island */ flightPaths: 'always' | 'build' | 'off'; /** a point to spend is spent by itself */ autoPoints: boolean;
  binds: Partial<Record<Scheme, Binds>>; /** which version of the keys `binds` was written with; only mendSettings writes it */ bindsV: number;
}
export interface SaveData {
  v: 1; settings: Settings; profile: Profile;
  name: string; hero: HeroId; color: number;
  lastLevel: LevelId; lastDifficulty: Difficulty;
  /** which of the two games was played last: its door on the front page stands open */ lastGame: 'guard' | 'swarm';
  /** what is kept between the nights of the other game, src/swarm/content/profile.ts */ swarm: SwarmProfile;
  /** one-time things already shown: tutorial steps, first encounters, new badges */ seen: string[];
}
export const defaultSettings = (): Settings => ({ quality: 'auto', master: 0.8, music: 0.7, sfx: 0.9, ambience: 0.8, damageNumbers: true, shake: 0.5, rumble: true, calm: 'auto', uiScale: 1, pour: 'hold', clickMove: true, invertCam: false, hints: true, showFps: false, cutin: true,
  autoAttack: { kbm: false, pad: false, touch: true }, castMode: 'show', assist: 'light', camLean: true, hitPause: true, words: true, clickWalk: false, touchSwap: false, flightPaths: 'always', autoPoints: false, binds: {}, bindsV: 0 });
export const defaultSave = (): SaveData => ({ v: 1, settings: defaultSettings(), profile: emptyProfile(), name: '', hero: 'linnea', color: 0, lastLevel: 'cove', lastDifficulty: 'proper', lastGame: 'guard', swarm: emptySwarm(), seen: [] });

const KEY = 'vitrine.save.v1';
/** as it was before the move to round four, untouched: written once, read by nobody but the export on the settings page */
const BEFORE = KEY + '.r3';
/** the same text as KEY, every time. An old tab that is still open writes over KEY and knows nothing of this one. */
const TWIN = KEY + '.r4';
/** the `gen` of a profile that has been through the move */
const MOVED = 4;
/** in `seen` while there is something to say about improvements that no longer exist */
export const TIDIED = 'note:bench';
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
/** Keep the shape of `base`, take values of matching type from `x`; unknown extra keys of open maps survive. */
function merge<T>(base: T, x: unknown): T {
  if (!isObj(base) || !isObj(x)) return typeof x === typeof base && Array.isArray(x) === Array.isArray(base) && x !== null ? (x as T) : base;
  const out: Record<string, unknown> = { ...base }; const open = Object.keys(base).length === 0;
  for (const k in x) if (Object.hasOwn(out, k)) out[k] = merge(out[k], x[k]); else if (open) out[k] = x[k];
  return out as T;
}
const own = (o: object, k: unknown): boolean => typeof k === 'string' && Object.hasOwn(o, k);
const texts = (a: unknown[]): string[] => [...new Set(a.filter((x): x is string => typeof x === 'string'))];
const counts = (m: Record<string, unknown>): Record<string, number> => Object.fromEntries(Object.entries(m).filter((e): e is [string, number] => typeof e[1] === 'number' && e[1] >= 0));
const num = (x: unknown, k: string): number => { const v = isObj(x) ? x[k] : 0; return typeof v === 'number' && Number.isFinite(v) ? v : 0; };
const genOf = (raw: unknown): number => (isObj(raw) ? num(raw.profile, 'gen') : 0);
/** Any save, from any version or by any hand, into one the game can trust: every id exists, every number is in range. `moved`: it came from before round four and had something to bring along. */
function move(raw: unknown, gen = genOf(raw)): { data: SaveData; moved: boolean } {
  const was = { gen, bindsV: isObj(raw) ? num(raw.settings, 'bindsV') : 0 };   // from the text itself: the merge fills in what is meant to be missing
  const d = merge(defaultSave(), raw), z = defaultSave(), s = d.settings, p = d.profile; d.v = 1;
  if (s.quality !== 'auto' && !own(QUALITY, s.quality)) s.quality = z.settings.quality; if (!['auto', 'on', 'off'].includes(s.calm)) s.calm = 'auto'; if (s.pour !== 'tap') s.pour = 'hold';
  if (s.castMode !== 'now') s.castMode = 'show'; if (!['off', 'light', 'strong'].includes(s.assist)) s.assist = 'light'; if (!['always', 'build', 'off'].includes(s.flightPaths)) s.flightPaths = 'always';
  for (const k of ['master', 'music', 'sfx', 'ambience', 'shake'] as const) s[k] = clamp(s[k], 0, 1); s.uiScale = clamp(s.uiScale, 0.85, 1.3);
  if (!own(HEROES, d.hero)) d.hero = z.hero; if (!CABINET.includes(d.lastLevel)) d.lastLevel = z.lastLevel; if (!own(DIFFICULTIES, d.lastDifficulty)) d.lastDifficulty = z.lastDifficulty; if (!(d.color in PLAYER_COLORS)) d.color = z.color; if (d.lastGame !== 'swarm') d.lastGame = 'guard';
  d.seen = texts(d.seen); p.achievements = texts(p.achievements); p.perks = texts(p.perks); p.kills = counts(p.kills); p.heroWins = counts(p.heroWins); p.daily = counts(p.daily);
  const blank: LevelRecord = { stars: {}, endlessWave: 0, endlessScore: 0, best: 0 };
  p.levels = Object.fromEntries(Object.entries(p.levels).filter(([, v]) => isObj(v)).map(([id, v]) => { const x = merge(blank, v); x.stars = Object.fromEntries(Object.entries(counts(x.stars)).map(([k, n]) => [k, Math.min(3, Math.floor(n))])); const far = (v as LevelRecord).far; if (typeof far === 'number' && far > 0) x.far = Math.min(1, far); return [id, x]; }));
  d.settings = mendSettings(s, was.bindsV);
  const m = migrateProfile(p as Profile & Record<string, unknown>, was.gen); d.profile = m.profile; for (const n of [...(m.refunded.length ? [TIDIED] : []), ...m.notes]) if (!d.seen.includes(n)) d.seen.push(n);   // what there is to say waits in `seen` until a menu has said it
  d.swarm = migrateSwarm(d.swarm); return { data: d, moved: m.moved };
}
export const migrate = (raw: unknown): SaveData => move(raw).data;
/** The larger of two numbers, both lists together, maps key by key, everything else ours. */
function most<T>(ours: T, theirs: unknown): T {
  if (typeof ours === 'number') return (typeof theirs === 'number' ? Math.max(ours, theirs) : ours) as T;
  if (Array.isArray(ours)) return (Array.isArray(theirs) ? [...new Set([...ours, ...theirs])] : ours) as T;
  if (!isObj(ours) || !isObj(theirs)) return ours; const out: Record<string, unknown> = { ...ours }; for (const k in theirs) out[k] = k in ours ? most(ours[k], theirs[k]) : theirs[k]; return out as T;
}
/** An old tab has written over us: ours from the twin, and on top of it what was won in that tab. That one is cleaned but not moved: what it had from before has been moved already. */
function heal(twin: unknown, raw: unknown): SaveData { const ours = move(twin).data, old = move(raw, MOVED).data; return { ...ours, profile: mergeMax(ours.profile, old.profile), swarm: { ...most(ours.swarm, old.swarm), last: ours.swarm.last }, seen: most(ours.seen, old.seen.filter((x) => !x.startsWith('note:'))) }; }

export class Store {
  data: SaveData;
  /** false when the browser refuses storage (private windows, blocked cookies): progress lasts until the tab closes */
  persistent = true;
  private subs = new Set<(d: SaveData) => void>(); private timer = 0; /** something here has not been written yet */ private dirty = false; /** what stood under KEY when we last looked or wrote, and what we had then: the difference is somebody else's, or ours */ private last: string | null = null; private base = '';
  constructor() {
    let text: string | null = null;
    try { text = localStorage.getItem(KEY); localStorage.setItem(KEY + '.t', '1'); localStorage.removeItem(KEY + '.t'); } catch { this.persistent = false; }
    const raw = parse(text); if (text && !isObj(raw)) try { localStorage.setItem(KEY + '.damaged', text); } catch { /* nowhere to keep it */ }
    this.last = text; this.data = this.read(raw, text); this.base = JSON.stringify(this.data); if (typeof addEventListener === 'undefined') return;
    addEventListener('pagehide', () => this.flush());
    // the same cabinet open in two tabs: the one that is not being played follows the other instead of undoing its progress
    const follow = (text: string | null): void => { const raw = parse(text); if (text === this.last || !isObj(raw)) return; if (this.dirty) this.join(raw, text); else { this.last = text; this.data = this.read(raw, text); this.base = JSON.stringify(this.data); } this.subs.forEach((f) => f(this.data)); };
    addEventListener('storage', (e) => { if (e.key === KEY) follow(e.newValue); });
    addEventListener('pageshow', (e) => { if (e.persisted) try { follow(localStorage.getItem(KEY)); } catch { /* no storage */ } });
  }
  /** What lies in storage, moved if it is old, and healed from the twin if an old tab has been at it, or if it is damaged or gone. */
  private read(raw: unknown, text: string | null): SaveData {
    if (!isObj(raw) || genOf(raw) < MOVED) { const twin = parse(look(TWIN)); if (genOf(twin) >= MOVED) { const d = isObj(raw) ? heal(twin, raw) : move(twin).data; this.write(d); return d; } }
    return this.keep(move(raw), text);
  }
  /** Another tab has written while something here was not written yet. An old one: what was won there is added. One like us: it is right in everything we have not touched since; where both have, the last one to write is, and that will be us. */
  private join(raw: Record<string, unknown>, text: string | null): void {
    this.last = text; if (genOf(raw) < MOVED) { this.data = heal(structuredClone(this.data), raw); return; }
    const theirs = move(raw).data, ours = this.data as unknown as Record<string, unknown>, was = JSON.parse(this.base) as Record<string, unknown>; for (const [k, v] of Object.entries(theirs)) if (JSON.stringify(ours[k]) === JSON.stringify(was[k])) ours[k] = v; this.base = JSON.stringify(theirs);
  }
  /** The text from before the move, once and for good: whatever goes wrong later, it is still there. */
  private keep(m: { data: SaveData; moved: boolean }, text: string | null): SaveData { if (m.moved && text) try { if (localStorage.getItem(BEFORE) === null) localStorage.setItem(BEFORE, text); } catch { /* nowhere to keep it */ } return m.data; }
  get settings(): Settings { return this.data.settings; }
  get profile(): Profile { return this.data.profile; }
  onChange(f: (d: SaveData) => void): () => void { this.subs.add(f); return () => this.subs.delete(f); }
  /** Mutate and save: `store.update(d => { d.name = 'Ada'; })`. */
  update(f: (d: SaveData) => void): void { f(this.data); this.touch(); }
  set<K extends keyof Settings>(k: K, v: Settings[K]): void { this.data.settings[k] = v; this.touch(); }
  setProfile(p: Profile): void { this.data.profile = p; this.touch(); this.flush(); }
  seen(id: string): boolean { return this.data.seen.includes(id); }
  /** Returns true the first time only. */
  once(id: string): boolean { if (this.seen(id)) return false; this.data.seen.push(id); this.touch(); return true; }
  forget(prefix: string): void { this.data.seen = this.data.seen.filter((s) => !s.startsWith(prefix)); this.touch(); }
  private touch(): void { this.dirty = true; this.subs.forEach((f) => f(this.data)); clearTimeout(this.timer); this.timer = setTimeout(() => this.flush(), 250) as unknown as number; }
  flush(): void {
    if (!this.dirty) return; const text = look(KEY), raw = text === this.last ? null : parse(text); if (isObj(raw)) { this.join(raw, text); this.subs.forEach((f) => f(this.data)); }
    if (this.write(this.data)) this.dirty = false;
  }
  /** Something else altogether from now on: whatever lies there is meant to go. */
  private replace(d: SaveData): void { this.data = d; this.last = look(KEY); this.touch(); this.flush(); }
  private write(d: SaveData): boolean { try { const j = JSON.stringify(d); localStorage.setItem(KEY, j); this.last = this.base = j; try { localStorage.setItem(TWIN, j); } catch { /* full: one is enough */ } return true; } catch { this.persistent = false; return false; } }
  /** The save from before the move as a text that can be brought in again, or null if there never was one. */
  exportOld(): string | null { let j: string | null = null; try { j = localStorage.getItem(BEFORE); } catch { /* no storage */ } return j && pack(j); }
  export(): string { return pack(JSON.stringify(this.data)); }
  /** Returns false when the text is not a whole, undamaged save. */
  import(text: string): boolean {
    try {
      const [tag, b, s] = text.trim().replace(/\s+/g, '').split('.'); if (tag !== 'VITRINE1' || !b) return false;
      const j = new TextDecoder().decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0))); if (sum(j) !== s) return false;
      const raw = JSON.parse(j); if (!isObj(raw) || !isObj(raw.profile)) return false;
      this.replace(this.keep(move(raw), j)); return true;
    } catch { return false; }
  }
  reset(): void { this.replace({ ...migrate(null), settings: this.data.settings }); }
}
const pack = (j: string): string => { const b = btoa(String.fromCharCode(...new TextEncoder().encode(j))).replace(/=+$/, ''); return `VITRINE1.${b}.${sum(j)}`; };
const look = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };   // no storage: nothing there
const parse = (s: string | null): unknown => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
const sum = (s: string): string => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
/** 'YYYY-MM-DD' in the player's own calendar. */
export const today = (): string => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
