/**
 * WebRTC data channels, introduced by a PeerJS broker. The broker only sees the handshake; game traffic goes straight between players
 * (or through a TURN relay when a firewall insists). PeerJS gives us the reliable lane; the lossy lane is a pre-negotiated RTCDataChannel on the same connection.
 */
import type { DataConnection, Peer, PeerOptions } from 'peerjs';
import { patient, realClock } from './clock';
import { NetError } from './errors';
import { newCode, type CloseReason, type Lane, type Link, type Listener, type Transport } from './transport';

const PREFIX = 'vitrine-room-';
const FAST_ID = 64, MAX_MSG = 262144;
const ICE: RTCIceServer[] = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] },
  { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
];
let options: PeerOptions = { debug: 0, config: { iceServers: ICE, sdpSemantics: 'unified-plan' } };
/** Point at another PeerJS server or other ICE servers. */
export function configurePeer(o: PeerOptions): void { options = { ...options, ...o }; }

const makePeer = async (id: string): Promise<Peer> => {
  if (typeof RTCPeerConnection === 'undefined') throw new NetError('unsupported');
  const { Peer } = await import('peerjs'); return new Peer(id, options);
};
const uid = (): string => { const b = crypto.getRandomValues(new Uint8Array(12)); let s = ''; for (const x of b) s += x.toString(16).padStart(2, '0'); return s; };

class PeerLink implements Link {
  private up = false; private closing = false; private failed = false; private fast: RTCDataChannel | null = null; private ready: ((ok: boolean) => void)[] = [];
  onMessage: (lane: Lane, d: Uint8Array) => void = () => {}; onClose: (why: CloseReason) => void = () => {};
  /** `whenOpen` resolves true once usable, false if the connection died first. */
  readonly whenOpen: Promise<boolean>;
  constructor(private readonly conn: DataConnection, readonly remote: string, private readonly after: () => void) {
    this.whenOpen = new Promise((ok) => this.ready.push(ok));
    try {
      const f = conn.peerConnection.createDataChannel('fast', { negotiated: true, id: FAST_ID, ordered: false, maxRetransmits: 0 });
      f.binaryType = 'arraybuffer'; f.onmessage = (e) => this.got('fast', e.data); f.onopen = () => { this.fast = f; this.check(); }; f.onclose = () => { this.fast = null; };
    } catch { /* the reliable lane carries everything */ }
    conn.on('open', () => { this.up = true; this.check(); setTimeout(() => this.settle(true), 2500); });
    conn.on('data', (d) => this.got('ctl', d));
    conn.on('error', () => { this.failed = true; if (!this.up) this.end(); });
    conn.on('close', () => this.end());
    conn.on('iceStateChanged', (s) => { if (s === 'failed') this.failed = true; });
  }
  private check(): void { if (this.up && this.fast) this.settle(true); }
  private settle(ok: boolean): void { const r = this.ready; this.ready = []; for (const f of r) f(ok); }
  private got(lane: Lane, d: unknown): void {
    if (this.closing || !(d instanceof ArrayBuffer || ArrayBuffer.isView(d)) || d.byteLength > MAX_MSG) return;
    this.onMessage(lane, d instanceof ArrayBuffer ? new Uint8Array(d) : new Uint8Array(d.buffer, d.byteOffset, d.byteLength));
  }
  get open(): boolean { return this.up && !this.closing && this.conn.open; }
  get buffered(): number { return (this.fast?.bufferedAmount ?? 0) + (this.conn.dataChannel?.bufferedAmount ?? 0); }
  send(lane: Lane, d: Uint8Array<ArrayBuffer>): void {
    if (!this.open) return;
    try { if (lane === 'fast' && this.fast) { if (this.fast.readyState === 'open' && this.fast.bufferedAmount < 262144) this.fast.send(d); } else void this.conn.send(d); } catch { /* a dying channel reports itself through onclose */ }
  }
  close(): void {
    if (this.closing) return; this.closing = true; this.settle(false);
    const t0 = performance.now(), wait = (): void => { const dc = this.conn.dataChannel; if (dc && dc.readyState === 'open' && dc.bufferedAmount > 0 && performance.now() - t0 < 1500) setTimeout(wait, 30); else setTimeout(() => { this.conn.close(); this.after(); }, 150); };
    wait();
  }
  private end(): void { this.settle(false); if (this.closing) return; this.closing = true; this.after(); try { this.conn.close(); } catch { /* already gone */ } this.onClose(this.failed ? 'lost' : 'closed'); }
}

const typeOf = (e: unknown): string => String((e as { type?: string })?.type ?? '');
/** Waits for the broker to accept us. Destroys the peer on failure. */
function opened(peer: Peer, ms: number): Promise<void> {
  return new Promise((ok, no) => {
    const done = (e?: NetError): void => { stop(); peer.off('open', onOpen); peer.off('error', onErr); if (e) { peer.destroy(); no(e); } else ok(); };
    const onOpen = (): void => done();
    const onErr = (e: unknown): void => { const t = typeOf(e); done(new NetError(t === 'browser-incompatible' ? 'unsupported' : 'network', t || String(e))); };
    const stop = patient(realClock, ms, () => done(new NetError('network', 'broker timeout')));
    peer.on('open', onOpen); peer.on('error', onErr);
  });
}

class PeerListener implements Listener {
  onLink: (l: Link) => void = () => {}; onReachable: () => void = () => {}; private dead = false; private wait = 250; private timer: ReturnType<typeof setTimeout> | undefined;
  constructor(readonly code: string, private readonly peer: Peer) {
    peer.on('connection', (c) => {
      if (c.serialization !== 'raw') { c.close(); return; }
      const l = new PeerLink(c, c.peer, () => {}); void l.whenOpen.then((ok) => { if (ok && !this.dead) this.onLink(l); else l.close(); });
      patient(realClock, 30000, () => { if (!l.open) l.close(); });
    });
    peer.on('error', () => { /* per-connection failures and broker hiccups; 'disconnected' does the repairing */ });
    peer.on('disconnected', () => { this.onReachable(); this.retry(); }); peer.on('open', () => { this.wait = 250; this.onReachable(); });
    addEventListener('pagehide', this.bye); addEventListener('online', this.now);
  }
  private bye = (e: PageTransitionEvent): void => { if (!e.persisted) this.close(); };
  private now = (): void => { if (!this.reachable) { clearTimeout(this.timer); this.timer = undefined; this.wait = 250; this.retry(0); } };
  /** Losing the broker does not touch players already connected; we only need it back so that new ones can find us. */
  private retry(ms = this.wait): void {
    if (this.dead || this.timer) return; this.wait = Math.min(30000, this.wait * 2);
    this.timer = setTimeout(() => { this.timer = undefined; if (this.dead || this.reachable) return; try { if (this.peer.disconnected && !this.peer.destroyed) this.peer.reconnect(); } catch { /* try again below */ } setTimeout(() => { if (!this.reachable) this.retry(); }, 5000); }, ms);
  }
  get reachable(): boolean { return this.peer.open && !this.peer.disconnected; }
  close(): void { if (this.dead) return; this.dead = true; clearTimeout(this.timer); removeEventListener('pagehide', this.bye); removeEventListener('online', this.now); setTimeout(() => this.peer.destroy(), 400); }
}

export const peerTransport: Transport = {
  kind: 'peer',
  async listen() {
    for (let i = 0; ; i++) {
      const code = newCode(), peer = await makePeer(PREFIX + code);
      try { await opened(peer, 12000); return new PeerListener(code, peer); }
      catch (e) { if (!(e instanceof NetError && e.detail === 'unavailable-id' && i < 6)) throw e; }
    }
  },
  async connect(code) {
    const peer = await makePeer('vitrine-guest-' + uid()); await opened(peer, 12000);
    const conn = peer.connect(PREFIX + code, { reliable: true, serialization: 'raw', label: 'ctl' });
    if (!conn) { peer.destroy(); throw new NetError('network', 'broker dropped'); }
    const link = new PeerLink(conn, 'host', () => peer.destroy());
    return new Promise<Link>((ok, no) => {
      const fail = (c: NetError): void => { stop(); no(c); peer.destroy(); };
      const stop = patient(realClock, 25000, () => fail(new NetError('timeout', 'no direct route')));
      peer.on('error', (e) => { if (typeOf(e) === 'peer-unavailable') fail(new NetError('not-found')); });
      void link.whenOpen.then((up) => {
        if (!up) { fail(new NetError('timeout', 'negotiation failed')); return; }
        stop(); ok(link);
        // the introduction is over: hang up on the broker, keep the friend
        setTimeout(() => { if (!peer.destroyed && !peer.disconnected) peer.disconnect(); }, 10000);
      });
    });
  },
};
