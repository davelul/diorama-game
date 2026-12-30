/** What the game uses: rooms are open to the internet and to other tabs of the same browser at once. */
import { NetError } from './errors';
import { connectLocal, listenLocal, localTransport } from './transport-local';
import { configurePeer, peerTransport } from './transport-peer';
import type { Link, Listener, Transport } from './transport';

export const autoTransport: Transport = {
  kind: 'auto',
  async listen(code) {
    const p = await peerTransport.listen(code); let l: Listener | null = null; try { l = listenLocal(p.code); } catch { /* only the internet, then */ }
    let cb: (l: Link) => void = () => {}; const link = (k: Link): void => cb(k); p.onLink = link; if (l) l.onLink = link;
    return { code: p.code, get reachable() { return p.reachable; }, get onLink() { return cb; }, set onLink(f) { cb = f; }, get onReachable() { return p.onReachable; }, set onReachable(f) { p.onReachable = f; }, refresh() { p.refresh?.(); }, close() { p.close(); l?.close(); } };
  },
  async connect(code) { try { return await connectLocal(code, 350); } catch (e) { if (!(e instanceof NetError)) throw e; } return peerTransport.connect(code); },
};
/** `?net=local` keeps everything inside this browser; `?net=peer` skips the tab shortcut; `?broker=localhost:9000` uses a PeerServer on this machine (loopback only, so a link cannot send anyone to a stranger's broker). */
export function pickTransport(p: URLSearchParams): Transport {
  const b = /^(localhost|127\.0\.0\.1):(\d{2,5})$/.exec(p.get('broker') ?? '');
  if (b) configurePeer({ host: b[1], port: +b[2], path: '/', secure: false, config: { iceServers: [] } });
  const n = p.get('net'); return n === 'local' ? localTransport : n === 'peer' ? peerTransport : autoTransport;
}
