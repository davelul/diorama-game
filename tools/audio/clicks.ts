/**
 * Finds clicks: single samples where a wave jumps although the sound around it is smooth.
 * A step or a kink shows as one tall spike in the third difference; a hat or a struck bar is tall there for hundreds of samples, before or after.
 * So every spike is measured against the loudest neighbourhood it has (3 ms on either side, and 25 ms for the hiss of the mix).
 */
export interface Click { /** sample */ at: number; /** height of the jump, full scale = 1 */ size: number; /** how far it sticks out of its surroundings */ ratio: number }
export interface ClickOptions { /** jumps smaller than this are not worth a word */ floor?: number; /** spike against surroundings */ ratio?: number; loop?: boolean }
export function clicks(x: ArrayLike<number>, sr: number, o: ClickOptions = {}): Click[] {
  const floor = o.floor ?? 0.002, want = o.ratio ?? 7, n = x.length, near = Math.max(24, Math.round(0.003 * sr)), wide = Math.round(0.025 * sr), gap = 4, d = new Float64Array(n + 3), sum = new Float64Array(n + 4), at = o.loop ? (i: number): number => x[(i + n) % n] : (i: number): number => (i < 0 || i >= n ? 0 : x[i]);
  for (let i = 0; i < n + 3; i++) d[i] = at(i) - 3 * at(i - 1) + 3 * at(i - 2) - at(i - 3); for (let i = 0; i < n + 3; i++) sum[i + 1] = sum[i] + d[i] * d[i];
  const N = n + 3, rms = (a: number, b: number): number => { a = Math.max(0, a); b = Math.min(N, b); return b - a < 8 ? 0 : Math.sqrt((sum[b] - sum[a]) / (b - a)); };
  // a low reed or a horn IS a row of spikes, one per period: the third tallest one close by says so (a dropout has only two, one at each end)
  const span = Math.round(0.02 * sr), company = (k: number, e: number): number => { const top = [0, 0, 0]; for (let j = Math.max(0, k - span); j < Math.min(N, k + span); j++) { if (Math.abs(j - k) < gap * 2) continue; const v = Math.abs(d[j]); if (v < e * 0.3 || v <= top[2]) continue; let c = j; for (let q = j; q < Math.min(N, j + gap * 2); q++) if (Math.abs(d[q]) > Math.abs(d[c])) c = q; top[2] = Math.abs(d[c]); top.sort((a, b) => b - a); j = c + gap * 2; } return top[2]; };
  const out: Click[] = []; let i = 0; while (i < N) {
    const v = Math.abs(d[i]); if (v < floor * 3) { i++; continue; }
    // the crest of this spike
    let k = i; for (let j = i; j < Math.min(N, i + 6); j++) if (Math.abs(d[j]) > Math.abs(d[k])) k = j; const e = Math.abs(d[k]); const about = Math.max(rms(k - gap - near, k - gap), rms(k + gap, k + gap + near), 0.7 * rms(k - gap - wide, k - gap), 0.7 * rms(k + gap, k + gap + wide), 1e-5), ratio = Math.min(e / about, e / (0.2 * company(k, e) + 1e-9)); if (ratio >= want) { out.push({ at: Math.max(0, k - 1), size: e / 3, ratio }); i = k + gap; } else i = Math.max(i, k) + 1;
  }
  return out;
}
