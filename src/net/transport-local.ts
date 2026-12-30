/** Same browser, other tab: BroadcastChannel. No network, no broker. Used for offline demos and end-to-end tests. */
import { NetError } from './errors';
import { newCode, type CloseReason, type Lane, type Link, type Listener, type Transport } from './transport';

type Msg = { to: string; from: string; k: 'syn' | 'ack' | 'fin' } | { to: string; from: string; k: 'ctl' | 'fast'; d: Uint8Array };
const chan = (code: string): BroadcastChannel => new BroadcastChannel('vitrine-room-' + code);
const uid = (): string => Math.random().toString(36).slice(2, 12);

class LocalLink implements Link {
  open = true; buffered = 0;
  onMessage: (lane: Lane, d: Uint8Array) => void = () => {}; onClose: (why: CloseReason) => void = () => {};
  constructor(private readonly ch: BroadcastChannel, private readonly me: string, readonly remote: string, private readonly gone: () => void) { addEventListener('pagehide', this.bye); }
  private bye = (): void => this.close();
  send(lane: Lane, d: Uint8Array<ArrayBuffer>): void { if (this.open) this.ch.postMessage({ to: this.remote, from: this.me, k: lane, d } satisfies Msg); }
  close(): void { if (!this.open) return; this.ch.postMessage({ to: this.remote, from: this.me, k: 'fin' } satisfies Msg); this.end(); }
  private end(): void { this.open = false; removeEventListener('pagehide', this.bye); this.gone(); }
  receive(m: Msg): void { if (!this.open) return; if (m.k === 'fin') { this.end(); this.onClose('closed'); } else if ((m.k === 'ctl' || m.k === 'fast') && m.d instanceof Uint8Array) this.onMessage(m.k, m.d); }
}
export const localTransport: Transport = {
  kind: 'local',
  async listen(code) { return listenLocal(code ?? newCode()); },
  connect: (code) => connectLocal(code, 1500),
};
export function listenLocal(code: string): Listener {
  if (typeof BroadcastChannel === 'undefined') throw new NetError('unsupported');
  const ch = chan(code), links = new Map<string, LocalLink>();
  const l: Listener = { code, reachable: true, onLink: () => {}, close() { for (const k of [...links.values()]) k.close(); setTimeout(() => ch.close(), 50); } };
  ch.onmessage = (e: MessageEvent<Msg>) => {
    const m = e.data; if (!m || m.to !== 'host') return;
    if (m.k === 'syn') { if (links.has(m.from)) return; const k = new LocalLink(ch, 'host', m.from, () => links.delete(m.from)); links.set(m.from, k); ch.postMessage({ to: m.from, from: 'host', k: 'ack' } satisfies Msg); l.onLink(k); }
    else links.get(m.from)?.receive(m);
  };
  return l;
}
export function connectLocal(code: string, timeout: number): Promise<Link> {
  if (typeof BroadcastChannel === 'undefined') return Promise.reject(new NetError('unsupported'));
  return new Promise((ok, no) => {
    const ch = chan(code), me = uid(); let link: LocalLink | null = null;
    const t = setTimeout(() => { ch.close(); no(new NetError('not-found', 'no tab answered')); }, timeout);
    ch.onmessage = (e: MessageEvent<Msg>) => {
      const m = e.data; if (!m || m.to !== me) return;
      if (m.k === 'ack' && !link) { clearTimeout(t); link = new LocalLink(ch, me, 'host', () => setTimeout(() => ch.close(), 50)); ok(link); } else link?.receive(m);
    };
    ch.postMessage({ to: 'host', from: me, k: 'syn' } satisfies Msg);
  });
}
