/**
 * Sound effects as small physical events: a string leaves the fingers, a beetle becomes lint, a button lands on oak.
 * Each recipe is rendered in a few variants with slightly different hands, then levelled to a target loudness,
 * so the whole mix hierarchy is written in the books (`lufs`). A new sound is a row in one of them; nothing here has to be touched.
 */
import { hp1, level, Rand, trim, type Sound } from './core';
import { book as monsters } from './books/monsters';
import { book as screen } from './books/screen';
import { book as things } from './books/things';
import { book as towers } from './books/towers';
import { book as wardens } from './books/wardens';
import { bed, type SfxSpec } from './books/kit';

export { CUT, OPEN, type SfxSpec } from './books/kit';
const BOOKS = { wardens, monsters, towers, things, screen };
/** every sound there is; no two books have the same one (tests/effects.test.ts) */
export const SFX: Readonly<Record<string, SfxSpec>> = Object.assign({}, ...Object.values(BOOKS));
if (import.meta.env?.DEV) { const all = Object.values(BOOKS).flatMap((b) => Object.keys(b)), twice = all.filter((k, i) => all.indexOf(k) !== i); if (twice.length) throw new Error(`sounds with two homes: ${twice.join(', ')}`); }
/** What a sound without a `limit` of its own gets: least seconds between two starts, and how many at once. */
const LIMIT: [number, number] = [0.08, 3];
export const limitOf = (id: string): [number, number] => SFX[id]?.limit ?? LIMIT;

/** Long and mostly low: baked at half the rate, at half the memory. New ones say `half` in their row. */
const HALF = /^(gate_|boss_|mech_(?!sand|saw)|evo_(?!snip|frost)|r_flint|die_boss|iron_slam|static_pulse|lamp_up|lamp_flare|q_flint|lav_puff)/;
export function renderSfx(id: string, variant: number, sr: number): Sound {
  const s = SFX[id]; if (!s) throw new Error(`no sfx ${id}`); if (sr >= 44100 && (s.half ?? HALF.test(id))) sr /= 2; let h = 7; for (const k of id) h = (h * 31 + k.charCodeAt(0)) | 0; const r = new Rand((h >>> 0) % 100003 + variant * 1009); const o = s.make(sr, r, variant); let ch = Array.isArray(o) ? o : [o];
  if (s.loop) { const n = ch[0].length, snd: Sound = n === 2 ** 17 ? { sr, ch, loop: [0, n / sr] } : bed(ch, sr, 0.28, n / sr - 0.3); level(snd.ch, sr, s.lufs, 0.8, 0.9); return snd; }
  for (const k of ch) hp1(k, sr, 22); ch = trim(ch, sr, -56); level(ch, sr, s.lufs, s.win ?? 0.2, 0.95); return { sr, ch };
}
