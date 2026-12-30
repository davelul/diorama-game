#!/usr/bin/env node
/**
 * A tiny PeerJS-compatible broker for development and tests: node tools/peer-broker.mjs [port]
 * Only introduces peers to each other; use it with `?broker=localhost:9000`. No dependencies, listens on loopback only.
 */
import http from 'node:http'; import { createHash } from 'node:crypto'; import { pathToFileURL } from 'node:url';

export function startBroker(port = 9000, host = '127.0.0.1') {
  const peers = new Map(); // id -> { token, socket }
  const waiting = new Map(); // like PeerServer: messages for an absent peer are held for 5 s, then the sender hears EXPIRE
  const text = (s, o) => { const b = Buffer.from(JSON.stringify(o)); const h = b.length < 126 ? Buffer.from([0x81, b.length]) : b.length < 65536 ? Buffer.from([0x81, 126, b.length >> 8, b.length & 255]) : null; if (h && s.writable) s.write(Buffer.concat([h, b])); };
  const srv = http.createServer((q, r) => { r.setHeader('access-control-allow-origin', '*'); r.end(/\/id/.test(q.url ?? '') ? Math.random().toString(36).slice(2) : '{"name":"vitrine dev broker"}'); });
  srv.on('upgrade', (req, s) => {
    const u = new URL(req.url, 'http://x'), id = u.searchParams.get('id') ?? '', token = u.searchParams.get('token'); s.on('error', () => {});
    s.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
    const old = peers.get(id); if (old && old.token !== token) { text(s, { type: 'ID-TAKEN', payload: { msg: 'ID is taken' } }); s.end(); return; }
    old?.socket.destroy(); const me = { token, socket: s }; peers.set(id, me); text(s, { type: 'OPEN' }); for (const w of waiting.get(id) ?? []) { clearTimeout(w.t); text(s, w.m); } waiting.delete(id);
    const gone = () => { if (peers.get(id) === me) peers.delete(id); }; s.on('close', gone); s.on('end', () => { gone(); s.end(); });
    let buf = Buffer.alloc(0), parts = [];
    s.on('data', (d) => {
      buf = Buffer.concat([buf, d]);
      for (;;) {
        if (buf.length < 2) return; const op = buf[0] & 15, fin = buf[0] >> 7; let n = buf[1] & 127, o = 2; if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); o = 4; } else if (n === 127) { if (buf.length < 10) return; n = Number(buf.readBigUInt64BE(2)); o = 10; }
        if (n > 1e6) { s.destroy(); return; } if (buf.length < o + 4 + n) return; const k = buf.subarray(o, o + 4), m = Buffer.from(buf.subarray(o + 4, o + 4 + n)); for (let i = 0; i < n; i++) m[i] ^= k[i & 3]; buf = buf.subarray(o + 4 + n);
        if (op === 8) { gone(); s.end(); return; } if (op === 9) { s.write(Buffer.concat([Buffer.from([0x8a, m.length]), m])); continue; } if (op > 2) continue;
        parts.push(m); if (!fin) continue; const t = Buffer.concat(parts).toString(); parts = []; let j; try { j = JSON.parse(t); } catch { continue; }
        if (j.type === 'HEARTBEAT' || !j.dst) continue; const to = peers.get(j.dst); if (to) { text(to.socket, { ...j, src: id }); continue; }
        const q = waiting.get(j.dst) ?? []; waiting.set(j.dst, q); if (q.length < 100) q.push({ m: { ...j, src: id }, t: setTimeout(() => { waiting.delete(j.dst); if (j.type === 'OFFER') text(s, { type: 'EXPIRE', src: j.dst, dst: id }); }, 5000) });
      }
    });
  });
  return new Promise((ok) => srv.listen(port, host, () => ok({ port: srv.address().port, peers, dropAll() { for (const p of peers.values()) p.socket.destroy(); }, close() { for (const p of peers.values()) p.socket.destroy(); srv.close(); } })));
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) { const b = await startBroker(+(process.argv[2] ?? 9000)); console.log(`broker on 127.0.0.1:${b.port}; open the game with ?broker=localhost:${b.port}`); }
