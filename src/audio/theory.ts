/** Notes, chords, scales and voice leading. Pure data in, pure data out; covered by tests/audio.theory.test.ts. */
const LETTER: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
export const pcOf = (s: string): number => { let p = LETTER[s[0].toLowerCase()]; for (const c of s.slice(1)) p += c === '#' ? 1 : c === 'b' ? -1 : 0; return (p + 12) % 12; };
/** 'c#5' → 73 */
export function midi(s: string): number { const m = /^([a-g])([#b]*)(-?\d)$/i.exec(s); if (!m) throw new Error(`bad note "${s}"`); let p = LETTER[m[1].toLowerCase()]; for (const c of m[2]) p += c === '#' ? 1 : -1; return p + 12 * (Number(m[3]) + 1); }

export type ScaleName = 'major' | 'mixolydian' | 'dorian' | 'aeolian' | 'harmonic' | 'phrygian' | 'lydian' | 'hijaz' | 'hirajoshi' | 'melodic';
export const SCALES: Record<ScaleName, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11], mixolydian: [0, 2, 4, 5, 7, 9, 10], dorian: [0, 2, 3, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10], harmonic: [0, 2, 3, 5, 7, 8, 11],
  phrygian: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], hijaz: [0, 1, 4, 5, 7, 8, 10], hirajoshi: [0, 2, 3, 7, 8], melodic: [0, 2, 3, 5, 7, 9, 11],
};

/** A written note. t and dur in units (eighths). midi −1 never appears: rests are gaps. */
export interface Note { t: number; dur: number; midi: number; acc: boolean; stac: boolean; orn: '' | 'm' | 'g' | 't' }
/**
 * Melody notation: `d5:2 e5 c#5:.5 -:2 ~:4 | …`. `:n` = length in eighths (default 1), `-` rest, `~` tie.
 * Suffixes after the length: `!` accent, `.` staccato, `m` mordent, `g` grace note, `t` tremolo.
 */
export function parseLine(src: string, bar: number, name = ''): Note[][] {
  const bars: Note[][] = []; let prev: Note | null = null;
  src.split('|').forEach((b, i) => {
    const out: Note[] = []; let t = 0;
    for (const tok of b.trim().split(/\s+/).filter(Boolean)) {
      const m = /^(-|~|[a-g][#b]*\d)(?::([\d.]*\d))?([!.mgt]*)$/i.exec(tok); if (!m) throw new Error(`${name}: bad token "${tok}" in bar ${i + 1}`);
      const dur = m[2] ? Number(m[2]) : 1;
      if (m[1] === '~') { if (prev) prev.dur += dur; } else if (m[1] === '-') prev = null;
      else { prev = { t, dur, midi: midi(m[1]), acc: m[3].includes('!'), stac: m[3].includes('.'), orn: m[3].includes('m') ? 'm' : m[3].includes('g') ? 'g' : m[3].includes('t') ? 't' : '' }; out.push(prev); }
      t += dur;
    }
    if (Math.abs(t - bar) > 1e-6) throw new Error(`${name}: bar ${i + 1} has ${t} units, expected ${bar} — "${b.trim()}"`);
    bars.push(out);
  });
  return bars;
}

export interface Chord { t: number; dur: number; name: string; root: number; bass: number; pcs: number[] /* root first */; must: number[] /* guide tones */ }
const Q: Record<string, [number[], number[]]> = {
  '': [[0, 4, 7], [4]], m: [[0, 3, 7], [3]], 5: [[0, 7], [0, 7]], 7: [[0, 4, 7, 10], [4, 10]], m7: [[0, 3, 7, 10], [3, 10]], maj7: [[0, 4, 7, 11], [4, 11]], 6: [[0, 4, 7, 9], [4, 9]], m6: [[0, 3, 7, 9], [3, 9]],
  dim: [[0, 3, 6], [3, 6]], m7b5: [[0, 3, 6, 10], [3, 6, 10]], o7: [[0, 3, 6, 9], [3, 6, 9]], aug: [[0, 4, 8], [4, 8]], sus4: [[0, 5, 7], [5]], sus2: [[0, 2, 7], [2]], '7sus': [[0, 5, 7, 10], [5, 10]],
  add9: [[0, 4, 7, 2], [4, 2]], madd9: [[0, 3, 7, 2], [3, 2]], 9: [[0, 4, 7, 10, 2], [4, 10, 2]], m9: [[0, 3, 7, 10, 2], [3, 10, 2]], maj9: [[0, 4, 7, 11, 2], [4, 11, 2]], '7b9': [[0, 4, 7, 10, 1], [4, 10, 1]],
};
export function parseChord(sym: string): Omit<Chord, 't' | 'dur'> {
  const m = /^([A-G][#b]?)([a-z0-9]*?)(?:\/([A-G][#b]?))?$/.exec(sym); if (!m || !(m[2] in Q)) throw new Error(`bad chord "${sym}"`);
  const root = pcOf(m[1]), [iv, must] = Q[m[2]]; return { name: sym, root, bass: m[3] ? pcOf(m[3]) : root, pcs: iv.map((i) => (root + i) % 12), must: must.map((i) => (root + i) % 12) };
}
/** Chord notation: `Dm | Gm/Bb:4 A7:2 | F`. Without lengths a bar is divided evenly. */
export function parseChords(src: string, bar: number, name = ''): Chord[][] {
  return src.split('|').map((b, i) => {
    const toks = b.trim().split(/\s+/); let t = 0; const out = toks.map((k) => { const [s, d] = k.split(':'); const dur = d ? Number(d) : bar / toks.length; const c = { t, dur, ...parseChord(s) }; t += dur; return c; });
    if (Math.abs(t - bar) > 1e-6) throw new Error(`${name}: chord bar ${i + 1} has ${t} units, expected ${bar}`); return out;
  });
}

/** Next scale tone above (+1) or below (−1) a pitch. */
export function step(m: number, scale: ReadonlySet<number>, dir: 1 | -1): number { let k = m + dir; for (let i = 0; i < 6 && !scale.has(((k % 12) + 12) % 12); i++) k += dir; return k; }
export const scaleSet = (rootPc: number, s: ScaleName): Set<number> => new Set(SCALES[s].map((i) => (i + rootPc) % 12));
/** Lowest pitch ≥ lo with pitch class pc. */
export const above = (pc: number, lo: number): number => lo + ((((pc - lo) % 12) + 12) % 12);
/** Octave of pc closest to m. */
export const nearest = (pc: number, m: number): number => { const a = above(pc, m - 6); return a; };

/**
 * Voice a chord with n voices inside [lo, hi], moving as little as possible from `prev`.
 * Keeps guide tones, avoids muddy low intervals, avoids doubling the third, penalises parallel fifths/octaves in the outer voices.
 */
export function voice(c: Pick<Chord, 'pcs' | 'must' | 'root'>, n: number, lo: number, hi: number, prev: number[] | null): number[] {
  const pool: number[] = []; for (let m = lo; m <= hi; m++) if (c.pcs.includes(m % 12)) pool.push(m);
  const need = c.must.slice(0, n); let best: number[] = pool.slice(0, n), bestCost = Infinity; const mid = (lo + hi) / 2; const cur: number[] = [];
  const score = (v: number[]): number => {
    let k = 0; const pcs = v.map((m) => m % 12), set = new Set(pcs); for (const p of need) if (!set.has(p)) k += 14; k += (Math.min(n, c.pcs.length) - set.size) * 4;
    const third = c.must[0]; if (pcs.filter((p) => p === third).length > 1) k += 5;
    for (let i = 1; i < v.length; i++) { const d = v[i] - v[i - 1]; if (d === 1) k += 7; if (d === 2) k += 1; if (v[i - 1] < 52 && d < 5) k += (5 - d) * 2.5; if (d > 12) k += (d - 12) * 1.5; }
    const centre = v.reduce((a, b) => a + b, 0) / v.length; k += Math.abs(centre - mid) * (prev ? 0.35 : 1.5);
    if (prev && prev.length === v.length) { for (let i = 0; i < v.length; i++) { const d = Math.abs(v[i] - prev[i]); k += d <= 2 ? d * 0.6 : d * 1.1; } const o0 = prev[prev.length - 1] - prev[0], o1 = v[v.length - 1] - v[0], mv = v[0] - prev[0], mt = v[v.length - 1] - prev[prev.length - 1]; if (mv && Math.sign(mv) === Math.sign(mt) && o0 % 12 === o1 % 12 && (o0 % 12 === 0 || o0 % 12 === 7)) k += 6; }
    return k;
  };
  const rec = (i: number): void => { if (cur.length === n) { const s = score(cur); if (s < bestCost) { bestCost = s; best = cur.slice(); } return; } for (let j = i; j <= pool.length - (n - cur.length); j++) { cur.push(pool[j]); rec(j + 1); cur.pop(); } };
  rec(0); return best;
}
/** A second voice under the melody: chord tones a third to a sixth below, moving smoothly. */
export function harmonize(mel: Note[], chordAt: (t: number) => Chord, scale: ReadonlySet<number>, prev: number | null): Note[] {
  let last = prev; return mel.map((n) => {
    const c = chordAt(n.t); let best = n.midi - 12, cost = Infinity;
    for (let d = 3; d <= 9; d++) { const m = n.midi - d, pc = ((m % 12) + 12) % 12, inC = c.pcs.includes(pc); if (!inC && !(scale.has(pc) && n.dur <= 1)) continue; const k = (inC ? 0 : 1.5) + (d === 3 || d === 4 || d === 8 || d === 9 ? 0 : d === 5 ? 1.2 : 2.2) + (last === null ? 0 : Math.abs(m - last) * 0.35); if (k < cost) { cost = k; best = m; } }
    last = best; return { ...n, midi: best, orn: '' };
  });
}
