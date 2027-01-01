/**
 * Generic codec for plain JSON-like data (numbers incl. NaN/±Infinity, strings, booleans, null, undefined, arrays, objects) with structural deltas.
 * Everything the hand-packed schemas do not know about goes through here, so a new GameState field can never silently vanish.
 */
import { ENEMY_IDS, HERO_IDS, TOWER_IDS } from '@/sim/types';
import { WireError, type BitReader, type BitWriter } from './bits';

export type Json = number | string | boolean | null | undefined | Json[] | { [k: string]: Json };

/** Static dictionary: these strings cost 10 bits. Order is part of the protocol (it is hashed into the handshake); append freely. */
const WORDS: string[] = [...new Set([
  ...ENEMY_IDS, ...HERO_IDS, ...TOWER_IDS,
  'cove', 'mill', 'stave', 'aurora', 'garden', 'temple', 'oasis', 'raincity', 'forge', 'aquarium', 'clouds', 'workshop', 'testbed', 'calm', 'proper', 'infestation', 'campaign', 'endless', 'daily',
  'tick', 'time', 'levelId', 'mode', 'difficulty', 'seed', 'mutators', 'phase', 'build', 'wave', 'victory', 'defeat', 'waves', 'buildT', 'ready', 'day', 'gold', 'goldEarned', 'lampHp', 'lampMaxHp', 'lampHitT', 'lampShield', 'dim',
  'heroes', 'enemies', 'towers', 'projectiles', 'pickups', 'soldiers', 'zones', 'mechs', 'plots', 'draft', 'waveLeft', 'waveSize', 'bossId', 'nextWave', 'speed', 'stars', 'score', 'stats', 'kills', 'leaked', 'built',
  'enemy', 'count', 'path', 'round', 'options', 'picked', 't', 'id', 'cd', 'cdMax', 'warnT', 'activeT', 'uses', 'playerId', 'name', 'charms', 'beams', 'alive', 'gone',
  'e', 'x', 'y', 'z', 'r', 'dir', 'by', 'plot', 'tower', 'level', 'branch', 'a', 'b', '', 'value', 'kind', 'type', 'index', 'dur', 'bonus', 'perfect', 'boss', 'dmg', 'hero', 'why', 'cooldown', 'locked', 'act', 'actT', 'actD',
  'spawn', 'hit', 'die', 'split', 'shieldbreak', 'shot', 'impact', 'chain', 'pulse', 'upgrade', 'sell', 'broke', 'jam', 'pour', 'coin', 'pickup', 'income', 'lamp', 'waveclear', 'dash', 'q', 'gate', 'entrance', 'gates', 'next', 'eta', 'left', 'free', 'canCall', 'mechwarn', 'mech', 'charm', 'ping', 'denied', 'pts',
  'select', 'reroll', 'on', 'v', 'cheat', 'what', 'm', 'players', 'color', 'perks', 'isHost', 'code', 'unlockedTowers', 'setup', 'slots', 'owner', 'hp', 'maxHp', 'vx', 'vy', 'vz',
  // release 4. Added at the end, so that nothing before it moves
  'cast', 'rank', 'unrank', 'mode', 'keep', 'twice', 'pass', 'slot', 'form', 'want', 'up', 'poured', 'cost', 'price', 'more', 'chest', 'xp', 'xpLost', 'nextTheme', 'reactions', 'reactKinds', 'react', 'reactDmg', 'kegs', 'chests',
  'kept', 'woke', 'craft', 'hand', 'talents', 'outfit', 'mastery', 'patient', 'byType', 'lampBy', 'lampDmg', 'perfect', 'bosses', 'elites', 'sold', 'early', 'spent', 'stolen', 'freed', 'oil', 'waiting', 'spare', 'holds', 'ember', 'prices', 'unlocked', 'waveSize', 'tx', 'tz', 'n', 'k', 'x2', 'z2', 'ok',
  'levelup', 'boon', 'chestopen', 'lampmend', 'bang', 'wake', 'burst', 'swing', 'sign', 'last', 'tell', 'len', 'towers', 'road', 's', 'heal', 'charmfx', 'jaws', 'flare', 'lampup', 'steal', 'escaped', 'card?', 'profile', 'player',
  'mixed', 'rush', 'column', 'armour', 'air', 'hunt', 'siege', 'debut', 'miniboss', 'wall', 'drop',
  'haste', 'thickshell', 'longnight', 'cheapbrass', 'openwindow', 'lightfingers', 'thinglass', 'magnifier', 'fullhouse', 'generous', 'inflation', 'waxedfloor', 'dampstrings', 'solo', 'fineyear', 'nobreaks',
  // blessings
  'brasstip', 'waxstring', 'sharpeye', 'feltsoles', 'quickfingers', 'pocketwatch', 'thrift', 'sewingkit', 'oilcan', 'sulphurtip', 'coldthread', 'stormtip', 'thorntip', 'huntluck', 'opening', 'knowenemy', 'splitquill',
  'lavendersachet', 'steadyhand', 'restless', 'firstimpression', 'afterdash', 'woolsocks', 'pinningneedle', 'collector', 'hotpennies', 'parade', 'spotter', 'masterkey', 'lampkeeper', 'thermal', 'fuse', 'tinderwood', 'glassheart',
  'deeproots', 'perfume', 'alchemy', 'longshot', 'pointblank', 'skypiercer', 'combo', 'oldmagic', 'readymade', 'fullturn', 'indelible', 'longway', 'appetite', 'packhunt', 'frombehind', 'sparehands', 'snowbead',
  'fulldraw', 'papercrane', 'bigbuttons', 'echo', 'overflow', 'gilder', 'grandfatherclock', 'chainreaction', 'fourwinds', 'starfall', 'lasthope', 'glasshearth', 'comeandgetit',
  // stars
  'bow1', 'bow2', 'bow3', 'bow4', 'bow5', 'bow6', 'bow7', 'wolf1', 'wolf2', 'wolf3', 'wolf4', 'wolf5', 'wolf6', 'crown1', 'crown2', 'crown3', 'crown4', 'crown5', 'crown6', 'crown7', 'hammer1', 'hammer2', 'hammer3',
  'hammer4', 'hammer5', 'hammer6', 'hammer7', 'ship1', 'ship2', 'ship3', 'ship4', 'ship5', 'ship6', 'flame1', 'flame2', 'flame3', 'flame4', 'flame5', 'flame6', 'owl1', 'owl2', 'owl3', 'owl4', 'owl5', 'owl6',
])];
/** All of them have to fit: a word past the end costs ten times as much and nobody notices (a test holds the number). */
export const WORD_COUNT = WORDS.length;
export const DICT = WORDS.slice(0, 512);
const INDEX = new Map(DICT.map((w, i) => [w, i]));

export function writeStr(w: BitWriter, s: string): void { const i = INDEX.get(s); if (i !== undefined) { w.bit(1); w.bits(i, 9); } else { w.bit(0); w.utf8(s.length > 1000 ? s.slice(0, 1000) : s); } }
export function readStr(r: BitReader): string { if (r.bit()) { const s = DICT[r.bits(9)]; if (s === undefined) throw new WireError('dict'); return s; } return r.utf8(); }

const isInt32 = (v: number): boolean => Number.isInteger(v) && v >= -2147483647 && v <= 2147483647;
/** Deep copy exactly as the other side will see it: non-integers rounded to f32, functions and symbols dropped to undefined. */
export function canon(v: unknown, depth = 0): Json {
  switch (typeof v) {
    case 'number': return Number.isInteger(v) ? (v === 0 ? 0 : v) : Math.fround(v);
    case 'string': return v.length > 1000 ? v.slice(0, 1000) : v;
    case 'boolean': return v;
    case 'object': {
      if (v === null) return null;
      if (depth > 12) throw new Error('net: state nests too deeply (cycle?)');
      if (Array.isArray(v) || ArrayBuffer.isView(v)) { const s = v as unknown as ArrayLike<unknown>, a: Json[] = new Array(s.length); for (let i = 0; i < s.length; i++) a[i] = canon(s[i], depth + 1); return a; }
      const o: { [k: string]: Json } = {}; for (const k in v as object) o[k] = canon((v as Record<string, unknown>)[k], depth + 1); return o;
    }
    default: return undefined;
  }
}
export function equal(a: Json, b: Json): boolean {
  if (a === b) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (typeof a === 'number') return a !== a && b !== b;
  if (typeof a !== 'object') return false;
  if (Array.isArray(a)) { if (!Array.isArray(b) || a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (!equal(a[i], b[i])) return false; return true; }
  if (Array.isArray(b)) return false;
  const oa = a as Record<string, Json>, ob = b as Record<string, Json>; let n = 0;
  for (const k in oa) { n++; if (!(k in ob) || !equal(oa[k], ob[k])) return false; }
  for (const _ in ob) n--;
  return n === 0;
}

const T = { UNDEF: 0, NULL: 1, FALSE: 2, TRUE: 3, INT: 4, F32: 5, F64: 6, STR: 7, ARR: 8, OBJ: 9, NAN: 10, INF: 11, NINF: 12 } as const;
export function writeValue(w: BitWriter, v: Json): void {
  switch (typeof v) {
    case 'number':
      if (isInt32(v)) { w.bits(T.INT, 4); w.sv(v); }
      else if (v !== v) w.bits(T.NAN, 4); else if (v === Infinity) w.bits(T.INF, 4); else if (v === -Infinity) w.bits(T.NINF, 4);
      else if (Math.fround(v) === v) { w.bits(T.F32, 4); w.f32(v); } else { w.bits(T.F64, 4); w.f64(v); }
      return;
    case 'string': w.bits(T.STR, 4); writeStr(w, v); return;
    case 'boolean': w.bits(v ? T.TRUE : T.FALSE, 4); return;
    case 'object':
      if (v === null) { w.bits(T.NULL, 4); return; }
      if (Array.isArray(v)) { w.bits(T.ARR, 4); w.uv(v.length); for (const e of v) writeValue(w, e); return; }
      { const ks = Object.keys(v); w.bits(T.OBJ, 4); w.uv(ks.length); for (const k of ks) { writeStr(w, k); writeValue(w, v[k]); } }
      return;
    default: w.bits(T.UNDEF, 4);
  }
}
/** Rejects prototype-polluting keys, absurd nesting and lengths that cannot fit in what is left of the message. */
export function readValue(r: BitReader, depth = 0): Json {
  if (depth > 14) throw new WireError('depth');
  switch (r.bits(4)) {
    case T.UNDEF: return undefined; case T.NULL: return null; case T.FALSE: return false; case T.TRUE: return true;
    case T.INT: return r.sv(); case T.F32: return r.f32(); case T.F64: return r.f64(); case T.STR: return readStr(r);
    case T.NAN: return NaN; case T.INF: return Infinity; case T.NINF: return -Infinity;
    case T.ARR: { const n = r.uv(65535); if (n * 4 > r.remaining) throw new WireError('array'); const a: Json[] = []; for (let i = 0; i < n; i++) a.push(readValue(r, depth + 1)); return a; }
    case T.OBJ: { const n = r.uv(65535); if (n * 10 > r.remaining) throw new WireError('object'); const o: Record<string, Json> = {}; for (let i = 0; i < n; i++) { const k = safeKey(readStr(r)); o[k] = readValue(r, depth + 1); } return o; }
    default: throw new WireError('tag');
  }
}
const safeKey = (k: string): string => { if (k === '__proto__' || k === 'constructor' || k === 'prototype') throw new WireError('key'); return k; };

function sameKeys(a: Record<string, Json>, b: Record<string, Json>): string[] | null { const ka = Object.keys(a), kb = Object.keys(b); if (ka.length !== kb.length) return null; for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return null; return ka; }
const isObj = (v: Json): v is Record<string, Json> => typeof v === 'object' && v !== null && !Array.isArray(v);
/** Structural delta between canonical values. Costs one bit when equal. */
export function writeDelta(w: BitWriter, a: Json, b: Json): void {
  if (a === b || equal(a, b)) { w.bit(0); return; }
  w.bit(1);
  if (Array.isArray(a) && Array.isArray(b)) {
    w.bit(1); w.uv(b.length); const n = Math.min(a.length, b.length);
    for (let i = 0; i < n; i++) writeDelta(w, a[i], b[i]);
    for (let i = n; i < b.length; i++) writeValue(w, b[i]);
    return;
  }
  if (isObj(a) && isObj(b)) { const ks = sameKeys(a, b); if (ks) { w.bit(1); for (const k of ks) writeDelta(w, a[k], b[k]); return; } }
  w.bit(0); writeValue(w, b);
}
/** Returns `a` itself (same reference) when nothing changed. Never mutates `a`. */
export function readDelta(r: BitReader, a: Json, depth = 0): Json {
  if (!r.bit()) return a;
  if (depth > 14) throw new WireError('depth');
  if (!r.bit()) return readValue(r, depth);
  if (Array.isArray(a)) { const n = r.uv(65535); if (n > r.remaining) throw new WireError('array'); const o: Json[] = []; for (let i = 0; i < n; i++) o.push(i < a.length ? readDelta(r, a[i], depth + 1) : readValue(r, depth + 1)); return o; }
  if (isObj(a)) { const o: Record<string, Json> = {}; for (const k in a) o[k] = readDelta(r, a[k], depth + 1); return o; }
  throw new WireError('delta');
}
