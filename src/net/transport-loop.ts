/** In-memory network with latency, jitter and loss, driven by a virtual clock. For unit tests and bots. */
import type { Clock } from './clock';
import { NetError } from './errors';
import { newCode, type CloseReason, type Lane, type Link, type Listener, type Transport } from './transport';

export interface Weather { /** one-way ms */ latency: number; /** ± ms, uniform */ jitter: number; /** 0..1 per packet of 1200 bytes */ loss: number }
export class LoopNet {
  weather: Weather; readonly bytes = { ctl: 0, fast: 0, ctlMsgs: 0, fastMsgs: 0 };
  /** total block, as if the cable were pulled */
  cut = false; private rooms = new Map<string, LoopListener>(); private n = 0;
  /** every link end created, newest last, so tests can break them */
  readonly links: LoopLink[] = [];
  constructor(readonly clock: Clock, readonly random: () => number, w: Partial<Weather> = {}) { this.weather = { latency: 0, jitter: 0, loss: 0, ...w }; }
  transport(): Transport {
    return {
      kind: 'loop',
      listen: async (again) => { if (again && this.rooms.has(again)) throw new NetError('network', 'unavailable-id'); let code = again ?? newCode(this.random); while (!again && this.rooms.has(code)) code = newCode(this.random); const l = new LoopListener(code, () => this.rooms.delete(code)); this.rooms.set(code, l); return l; },
      connect: (code) => new Promise((ok, no) => {
        this.clock.after(this.weather.latency * 4 + 1, () => {
          const l = this.rooms.get(code); if (this.cut) return no(new NetError('timeout')); if (!l) return no(new NetError('not-found'));
          const a = new LoopLink(this, 'c' + ++this.n), b = new LoopLink(this, 'c' + this.n); a.peer = b; b.peer = a; this.links.push(a, b); ok(a); l.onLink(b);
        });
      }),
    };
  }
}
class LoopListener implements Listener { reachable = true; onLink: (l: Link) => void = () => {}; constructor(readonly code: string, private done: () => void) {} close(): void { this.done(); } }
export class LoopLink implements Link {
  peer!: LoopLink; open = true; buffered = 0; private lastCtl = 0; sent = 0;
  onMessage: (lane: Lane, d: Uint8Array) => void = () => {}; onClose: (why: CloseReason) => void = () => {};
  constructor(private net: LoopNet, readonly remote: string) {}
  private delay(): number { const w = this.net.weather; return Math.max(0, w.latency + (this.net.random() * 2 - 1) * w.jitter); }
  send(lane: Lane, data: Uint8Array<ArrayBuffer>): void {
    if (!this.open) return; const n = this.net, w = n.weather, pk = Math.max(1, Math.ceil(data.length / 1200)), copy = data.slice();
    n.bytes[lane] += data.length; n.bytes[lane === 'ctl' ? 'ctlMsgs' : 'fastMsgs']++; this.sent += data.length;
    let d = this.delay();
    if (lane === 'fast') { if (n.cut) return; for (let i = 0; i < pk; i++) if (n.random() < w.loss) return; }
    else {
      if (n.cut) { n.clock.after(300, () => this.send(lane, copy)); return; }
      for (let i = 0; i < pk; i++) while (n.random() < w.loss) d += 200 + w.latency * 2;
      const at = Math.max(this.lastCtl, n.clock.now() + d); this.lastCtl = at; d = at - n.clock.now();
    }
    n.clock.after(d, () => { if (this.peer.open) this.peer.onMessage(lane, copy); });
  }
  close(): void { if (!this.open) return; this.open = false; const at = Math.max(this.lastCtl, this.net.clock.now() + this.net.weather.latency); this.net.clock.after(at - this.net.clock.now() + 1, () => this.peer.drop('closed')); }
  /** Simulate an abrupt failure on this end. */
  drop(why: CloseReason): void { if (!this.open) return; this.open = false; this.onClose(why); }
}
