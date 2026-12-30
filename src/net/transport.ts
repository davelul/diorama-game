/**
 * What rooms and sessions need from the outside world: bytes to and from peers, on two lanes.
 * `ctl` is reliable and ordered. `fast` may lose, reorder or (never) duplicate; nothing sent on it is retransmitted.
 */
export type Lane = 'ctl' | 'fast';
export type CloseReason = 'closed' /* the other side said goodbye or went away */ | 'lost' /* network failure */;

export interface Link {
  readonly remote: string;
  readonly open: boolean;
  /** bytes waiting in the browser's send buffer, for congestion control */
  readonly buffered: number;
  send(lane: Lane, data: Uint8Array<ArrayBuffer>): void;
  /** Flushes `ctl` as well as the platform allows, then closes. Does not call `onClose`. */
  close(): void;
  onMessage: (lane: Lane, data: Uint8Array) => void;
  onClose: (why: CloseReason) => void;
}
export interface Listener {
  readonly code: string;
  /** false while the meeting point (broker) is unreachable: existing links still work, new players cannot find the room */
  readonly reachable: boolean;
  onReachable?: () => void;
  onLink: (l: Link) => void;
  /** the machine has slept or changed networks: make sure that the meeting point still knows us */
  refresh?(): void;
  close(): void;
}
export interface Transport {
  readonly kind: string;
  /** Open a room, under a fresh code or under the one of a room that broke off. Rejects with NetError. */
  listen(code?: string): Promise<Listener>;
  /** Resolves once both lanes are open. Rejects with NetError: 'not-found' | 'timeout' | 'network' | 'unsupported'. */
  connect(code: string): Promise<Link>;
}

/** No I, L, O: they are read as 1 and 0. */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ';
export function newCode(random: () => number = secureRandom): string { let s = ''; for (let i = 0; i < 5; i++) s += ALPHABET[Math.floor(random() * ALPHABET.length)]; return s; }
function secureRandom(): number { try { return crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296; } catch { return Math.random(); } }
export const isCode = (s: string): boolean => /^[A-Z]{5}$/.test(s);

/** Rate limiter: `rate` tokens per second, bursts up to `cap`. */
export class Bucket {
  private t: number; private n: number;
  constructor(private readonly rate: number, private readonly cap: number, now: number) { this.t = now; this.n = cap; }
  take(now: number, k = 1): boolean { this.n = Math.min(this.cap, this.n + Math.max(0, now - this.t) / 1000 * this.rate); this.t = now; if (this.n < k) return false; this.n -= k; return true; }
}
