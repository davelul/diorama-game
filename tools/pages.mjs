/**
 * A finished build served the way GitHub Pages serves it: from a sub-path, static files only, with the same caching (ten minutes for everything, the page itself
 * included), and with the old files gone as soon as a new release is out.
 *   const site = await openSite(dir); site.url → http://127.0.0.1:…/diorama-game/ ; site.publish(otherDir) ; site.close()
 *   node tools/pages.mjs dist [port]
 */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { pathToFileURL } from 'node:url'; import { gzipSync } from 'node:zlib';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.webp': 'image/webp', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
export async function openSite(dir, { port = 0, sub = '/diorama-game/', maxAge = 600 } = {}) {
  let root = path.resolve(dir); const missing = new Set(), log = [], packed = new Map(); /** the host packs text on the way */ const gz = (body, tag) => { let x = packed.get(tag); if (!x) packed.set(tag, (x = gzipSync(body))); return x; };
  const srv = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://x'), p = decodeURIComponent(u.pathname); const no = () => { missing.add(p); r.writeHead(404, { 'content-type': 'text/html' }).end('<h1>404</h1>There isn\'t a GitHub Pages site here.'); };
    if (p + '/' === sub) { r.writeHead(301, { location: sub }).end(); return; } if (!p.startsWith(sub)) return no();
    const f = path.join(root, p.slice(sub.length) || 'index.html'); if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return no();
    const body = fs.readFileSync(f), etag = '"' + createHash('sha1').update(body).digest('hex').slice(0, 16) + '"', head = { 'cache-control': `max-age=${maxAge}`, etag, 'access-control-allow-origin': '*' }; log.push(p);
    if (q.headers['if-none-match'] === etag) { r.writeHead(304, head).end(); return; } const zip = /\.(html|js|css|json|svg|webmanifest)$/.test(f) && /gzip/.test(q.headers['accept-encoding'] ?? ''), out = zip ? gz(body, etag) : body; r.writeHead(200, { ...head, 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream', ...(zip ? { 'content-encoding': 'gzip', vary: 'Accept-Encoding' } : {}), 'content-length': out.length }); r.end(q.method === 'HEAD' ? undefined : out);
  });
  await new Promise((ok) => srv.listen(port, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${srv.address().port}${sub}`, missing, log, publish(d) { root = path.resolve(d); }, close() { srv.closeAllConnections?.(); srv.close(); } };
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) { const s = await openSite(process.argv[2] ?? 'dist', { port: +(process.argv[3] ?? 8080) }); console.log(s.url); }
