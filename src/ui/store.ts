/** Everything that survives a reload: versioned, tolerant of missing storage, exportable as a short text. */
import { CABINET, DIFFICULTIES, emptyProfile, HEROES, migrateProfile, type LevelRecord, type Profile } from '@/content';
import { QUALITY, type QualityName } from '@/render/quality';
import { clamp } from '@/core/math';
import { PLAYER_COLORS } from '@/core/palette';
import type { Difficulty, HeroId, LevelId } from '@/sim/types';
import type { Binds, Scheme } from '@/core/input';
import { emptySwarm, type SwarmProfile } from '@/swarm/content/profile';
import { STAGE_IDS } from '@/swarm/types';

export interface Settings {
  quality: 'auto' | QualityName;
  master: number; music: number; sfx: number; ambience: number;   // 0..1
  damageNumbers: boolean; shake: number /* 0..1 */; rumble: boolean;
  /** 'auto' follows prefers-reduced-motion */ calm: 'auto' | 'on' | 'off';
  uiScale: number;                 // 0.85..1.3
  pour: 'hold' | 'tap';            // tap = pay at once
  clickMove: boolean; invertCam: boolean; hints: boolean; showFps: boolean; /** the picture strip when you use your great ability */ cutin: boolean;
  binds: Partial<Record<Scheme, Binds>>;
}
export interface SaveData {
  v: 1; settings: Settings; profile: Profile;
  name: string; hero: HeroId; color: number;
  lastLevel: LevelId; lastDifficulty: Difficulty;
  /** which of the two games was played last: its door on the front page stands open */ lastGame: 'guard' | 'swarm';
  /** what is kept between the nights of the other game, src/swarm/content/profile.ts */ swarm: SwarmProfile;
  /** one-time things already shown: tutorial steps, first encounters, new badges */ seen: string[];
}
export const defaultSettings = (): Settings => ({ quality: 'auto', master: 0.8, music: 0.7, sfx: 0.9, ambience: 0.8, damageNumbers: true, shake: 0.5, rumble: true, calm: 'auto', uiScale: 1, pour: 'hold', clickMove: true, invertCam: false, hints: true, showFps: false, cutin: true, binds: {} });
export const defaultSave = (): SaveData => ({ v: 1, settings: defaultSettings(), profile: emptyProfile(), name: '', hero: 'linnea', color: 0, lastLevel: 'cove', lastDifficulty: 'proper', lastGame: 'guard', swarm: emptySwarm(), seen: [] });

const KEY = 'vitrine.save.v1';
/** in `seen` while there is something to say about improvements that no longer exist */
export const TIDIED = 'note:bench';
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
/** Keep the shape of `base`, take values of matching type from `x`; unknown extra keys of open maps survive. */
function merge<T>(base: T, x: unknown): T {
  if (!isObj(base) || !isObj(x)) return typeof x === typeof base && Array.isArray(x) === Array.isArray(base) && x !== null ? (x as T) : base;
  const out: Record<string, unknown> = { ...base }; const open = Object.keys(base).length === 0;
  for (const k in x) if (k in out) out[k] = merge(out[k], x[k]); else if (open) out[k] = x[k];
  return out as T;
}
const own = (o: object, k: unknown): boolean => typeof k === 'string' && Object.hasOwn(o, k);
const texts = (a: unknown[]): string[] => [...new Set(a.filter((x): x is string => typeof x === 'string'))];
const counts = (m: Record<string, unknown>): Record<string, number> => Object.fromEntries(Object.entries(m).filter((e): e is [string, number] => typeof e[1] === 'number' && e[1] >= 0));
/** Any save, from any version or by any hand, into one the game can trust: every id exists, every number is in range. */
export function migrate(raw: unknown): SaveData {
  const d = merge(defaultSave(), raw), z = defaultSave(), s = d.settings, p = d.profile; d.v = 1;
  if (s.quality !== 'auto' && !own(QUALITY, s.quality)) s.quality = z.settings.quality; if (!['auto', 'on', 'off'].includes(s.calm)) s.calm = 'auto'; if (s.pour !== 'tap') s.pour = 'hold';
  for (const k of ['master', 'music', 'sfx', 'ambience', 'shake'] as const) s[k] = clamp(s[k], 0, 1); s.uiScale = clamp(s.uiScale, 0.85, 1.3);
  if (!own(HEROES, d.hero)) d.hero = z.hero; if (!CABINET.includes(d.lastLevel)) d.lastLevel = z.lastLevel; if (!own(DIFFICULTIES, d.lastDifficulty)) d.lastDifficulty = z.lastDifficulty; if (!(d.color in PLAYER_COLORS)) d.color = z.color; if (d.lastGame !== 'swarm') d.lastGame = 'guard';
  d.seen = texts(d.seen); p.achievements = texts(p.achievements); p.perks = texts(p.perks); p.kills = counts(p.kills); p.heroWins = counts(p.heroWins); p.daily = counts(p.daily);
  const blank: LevelRecord = { stars: {}, endlessWave: 0, endlessScore: 0, best: 0 };
  p.levels = Object.fromEntries(Object.entries(p.levels).filter(([, v]) => isObj(v)).map(([id, v]) => { const x = merge(blank, v); x.stars = Object.fromEntries(Object.entries(counts(x.stars)).map(([k, n]) => [k, Math.min(3, Math.floor(n))])); const far = (v as LevelRecord).far; if (typeof far === 'number' && far > 0) x.far = Math.min(1, far); return [id, x]; }));
  const m = migrateProfile(p as Profile & Record<string, unknown>); d.profile = m.profile; if (m.refunded.length && !d.seen.includes(TIDIED)) d.seen.push(TIDIED);   // told once, on the next menu
  tidyNights(d.swarm); return d;
}
/** what is kept between the nights of Night Swarm: the same care */
function tidyNights(w: SwarmProfile): void {
  const z = emptySwarm(), some = <T extends object>(m: unknown, base: T): Record<string, T> => Object.fromEntries(Object.entries(isObj(m) ? m : {}).filter(([, v]) => isObj(v)).map(([k, v]) => [k, merge(base, v)]));
  for (const k of ['gold', 'earned', 'runs', 'dawns', 'time'] as const) w[k] = Number.isFinite(w[k]) ? Math.max(0, w[k]) : 0;
  w.meta = counts(w.meta); w.nights = counts(w.nights) as SwarmProfile['nights']; w.daily = counts(w.daily); w.errands = counts(w.errands); w.kills = counts(w.kills) as SwarmProfile['kills'];
  w.heroes = some(w.heroes, { xp: 0, trait: 0, dawns: 0, best: 0 }) as SwarmProfile['heroes']; w.best = some(w.best, { time: 0, score: 0, level: 0 }) as SwarmProfile['best']; w.endless = some(w.endless, { time: 0, score: 0 }) as SwarmProfile['endless'];
  for (const k of ['done', 'weapons', 'passives', 'relics', 'figures', 'stages', 'seenRelics', 'evolved', 'secrets'] as const) (w[k] as string[]) = texts(w[k]);
  const l = w.last; if (!STAGE_IDS.includes(l.stage)) l.stage = z.last.stage; l.night = clamp(Math.round(l.night) || 1, 1, 10); if (!own(HEROES, l.hero)) l.hero = z.last.hero; l.vows = texts(l.vows);
}

export class Store {
  data: SaveData;
  /** false when the browser refuses storage (private windows, blocked cookies): progress lasts until the tab closes */
  persistent = true;
  private subs = new Set<(d: SaveData) => void>(); private timer = 0; /** something here has not been written yet */ private dirty = false;
  constructor() {
    let text: string | null = null;
    try { text = localStorage.getItem(KEY); localStorage.setItem(KEY + '.t', '1'); localStorage.removeItem(KEY + '.t'); } catch { this.persistent = false; }
    const raw = parse(text); if (text && !isObj(raw)) try { localStorage.setItem(KEY + '.damaged', text); } catch { /* nowhere to keep it */ }
    this.data = migrate(raw); if (typeof addEventListener === 'undefined') return;
    addEventListener('pagehide', () => this.flush());
    // the same cabinet open in two tabs: the one that is not being played follows the other instead of undoing its progress
    const follow = (text: string | null): void => { const raw = parse(text); if (this.dirty || !isObj(raw)) return; this.data = migrate(raw); this.subs.forEach((f) => f(this.data)); };
    addEventListener('storage', (e) => { if (e.key === KEY) follow(e.newValue); });
    addEventListener('pageshow', (e) => { if (e.persisted) try { follow(localStorage.getItem(KEY)); } catch { /* no storage */ } });
  }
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
  flush(): void { if (!this.dirty) return; try { localStorage.setItem(KEY, JSON.stringify(this.data)); this.dirty = false; } catch { this.persistent = false; } }
  export(): string { const j = JSON.stringify(this.data); const b = btoa(String.fromCharCode(...new TextEncoder().encode(j))).replace(/=+$/, ''); return `VITRINE1.${b}.${sum(j)}`; }
  /** Returns false when the text is not a whole, undamaged save. */
  import(text: string): boolean {
    try {
      const [tag, b, s] = text.trim().replace(/\s+/g, '').split('.'); if (tag !== 'VITRINE1' || !b) return false;
      const j = new TextDecoder().decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0))); if (sum(j) !== s) return false;
      const raw = JSON.parse(j); if (!isObj(raw) || !isObj(raw.profile)) return false;
      this.data = migrate(raw); this.touch(); this.flush(); return true;
    } catch { return false; }
  }
  reset(): void { const keep = this.data.settings; this.data = defaultSave(); this.data.settings = keep; this.touch(); this.flush(); }
}
const parse = (s: string | null): unknown => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
const sum = (s: string): string => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
/** 'YYYY-MM-DD' in the player's own calendar. */
export const today = (): string => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
