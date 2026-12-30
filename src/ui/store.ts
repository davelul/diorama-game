/** Everything that survives a reload: versioned, tolerant of missing storage, exportable as a short text. */
import { emptyProfile, type Profile } from '@/content';
import type { QualityName } from '@/render/quality';
import type { Difficulty, HeroId, LevelId } from '@/sim/types';
import type { Binds, Scheme } from '@/core/input';

export interface Settings {
  quality: 'auto' | QualityName;
  master: number; music: number; sfx: number; ambience: number;   // 0..1
  damageNumbers: boolean; shake: number /* 0..1 */; rumble: boolean;
  /** 'auto' follows prefers-reduced-motion */ calm: 'auto' | 'on' | 'off';
  uiScale: number;                 // 0.85..1.3
  pour: 'hold' | 'tap';            // tap = pay at once
  clickMove: boolean; invertCam: boolean; hints: boolean; showFps: boolean;
  binds: Partial<Record<Scheme, Binds>>;
}
export interface SaveData {
  v: 1; settings: Settings; profile: Profile;
  name: string; hero: HeroId; color: number;
  lastLevel: LevelId; lastDifficulty: Difficulty;
  /** one-time things already shown: tutorial steps, first encounters, new badges */ seen: string[];
}
export const defaultSettings = (): Settings => ({ quality: 'auto', master: 0.8, music: 0.7, sfx: 0.9, ambience: 0.8, damageNumbers: true, shake: 0.7, rumble: true, calm: 'auto', uiScale: 1, pour: 'hold', clickMove: true, invertCam: false, hints: true, showFps: false, binds: {} });
export const defaultSave = (): SaveData => ({ v: 1, settings: defaultSettings(), profile: emptyProfile(), name: '', hero: 'linnea', color: 0, lastLevel: 'cove', lastDifficulty: 'proper', seen: [] });

const KEY = 'vitrine.save.v1';
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
/** Keep the shape of `base`, take values of matching type from `x`; unknown extra keys of open maps survive. */
function merge<T>(base: T, x: unknown): T {
  if (!isObj(base) || !isObj(x)) return typeof x === typeof base && Array.isArray(x) === Array.isArray(base) && x !== null ? (x as T) : base;
  const out: Record<string, unknown> = { ...base }; const open = Object.keys(base).length === 0;
  for (const k in x) if (k in out) out[k] = merge(out[k], x[k]); else if (open) out[k] = x[k];
  return out as T;
}
export function migrate(raw: unknown): SaveData { return merge(defaultSave(), raw); }

export class Store {
  data: SaveData;
  /** false when the browser refuses storage (private windows, blocked cookies): progress lasts until the tab closes */
  persistent = true;
  private subs = new Set<(d: SaveData) => void>(); private timer = 0;
  constructor() {
    let raw: unknown = null;
    try { const s = localStorage.getItem(KEY); raw = s ? JSON.parse(s) : null; localStorage.setItem(KEY + '.t', '1'); localStorage.removeItem(KEY + '.t'); } catch { this.persistent = false; }
    this.data = migrate(raw);
    if (typeof addEventListener !== 'undefined') addEventListener('pagehide', () => this.flush());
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
  private touch(): void { this.subs.forEach((f) => f(this.data)); clearTimeout(this.timer); this.timer = setTimeout(() => this.flush(), 250) as unknown as number; }
  flush(): void { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { this.persistent = false; } }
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
const sum = (s: string): string => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
/** 'YYYY-MM-DD' in the player's own calendar. */
export const today = (): string => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
