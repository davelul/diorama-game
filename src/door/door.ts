/**
 * The page's own loading screen. Bundled into one small classic script and written into index.html by vite.config.ts, so it stands there from the first paint:
 * the name of the game where the title page will have it, the night sky with the twelve islands of the map, which light up one after the other as their pictures arrive, and the Hearth, which burns as bright as we have come far.
 * It fetches every file the game has (`__files`, also from vite.config.ts), with progress in bytes, patience and a second try, and keeps the pictures in memory.
 * The game tells it how its own part is going (api.ts). In the end the view flies to the island the title page shows, through the clouds, and the living one takes over.
 */
import { getLang } from '../core/i18n';
import { COLOURS } from '../ui/colours';
import { logo } from '../ui/logo';
import { halftoneMask } from '../ui/patterns';
import { rootSize } from '../ui/scale';
import type { Door, DoorFile, DoorWord } from './api';
import { CLOUD_ART, DRAKE_ART, HEARTH_ART, SKY_ART, VEIL_ART } from './art';
import { homeOf, PLACES } from './places';
import { LABELS, NAMES, SAY, WORDS } from './words';

const q = new URLSearchParams(location.search), held = q.get('door'), doc = document, root = doc.documentElement, now = (): number => performance.now();
const L = getLang() === 'no' ? 1 : 0; root.lang = L ? 'no' : 'en';
const read = (k: string): any => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? {}; } catch { return {}; } };
const save = read('vitrine.save.v1'), ids = Object.keys(NAMES), level = homeOf(save.profile?.levels, save.lastLevel), kept = save.settings ?? {};
const calm = kept.calm === 'on' || (kept.calm !== 'off' && matchMedia('(prefers-reduced-motion: reduce)').matches), tint = (k: string): [string, string] => (COLOURS as Record<string, [string, string]>)[k];
const say = (w: [string, string], n = level): string => w[L].replace('{n}', (NAMES[n] ?? NAMES[level])[L]);
const el = (html: string): HTMLElement => { const t = doc.createElement('template'); t.innerHTML = html; return t.content.firstElementChild as HTMLElement; };
const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- what is seen
const size = (): void => { root.style.fontSize = `${rootSize(innerWidth, innerHeight, kept.uiScale || 1).rem.toFixed(2)}px`; };
const mood = calm ? 'calm' : '', style = `--ht:${halftoneMask().replace(/"/g, "'")};--lv:${tint(level)[0]};--lv-2:${tint(level)[1]}`;
const isle = (k: string, [x, y, w]: readonly number[]): string => `<i data-l="${k}" style="left:${x}%;top:${y}%;width:${w}%;--t:${(5 + (x % 4) * 0.9).toFixed(1)}s;--d:-${y % 7}s"><i><svg class="d-dark"><use href="#d-isle"/></svg><b></b><svg class="d-star" viewBox="-20 -20 40 40"><path d="M0-18 4.500-5 15 0 4.500 5 0 18-4.500 5-15 0-4.500-5Z"/></svg></i></i>`;
const scene = el(`<div id="dscene" aria-hidden="true" class="${mood}" style="${style}"><div class="d-set"><div class="d-cab">${SKY_ART}<div class="d-rooms">${ids.map((k) => isle(k, PLACES[k])).join('')}</div>${CLOUD_ART}</div></div><div class="d-veil">${VEIL_ART}</div><div class="d-veil r">${VEIL_ART}</div></div>`);
const face = el(`<div id="door" class="${mood}" style="${style}"><i class="slab"></i><i class="d-glow"></i><i class="slabdots"></i><div class="d-lamp" aria-hidden="true">${HEARTH_ART}${calm ? '' : `<div class="d-fly"><i><i><b>${DRAKE_ART}</b></i></i></div>`}</div><div class="brand"><h1>${logo('biglogo')}</h1><p class="latin">${SAY.tagline[L]}</p></div><div class="d-foot"><p class="d-label latin"></p><div class="d-line"><span class="d-num" aria-hidden="true"><b>0</b><small>%</small></span><span class="d-word" role="status"><b></b><small></small></span></div><div class="d-bar" role="progressbar" aria-label="${SAY.loading[L]}" aria-valuemin="0" aria-valuemax="100"><i></i></div><button class="d-go" type="button" hidden><b></b><small></small></button></div></div>`);
const $ = (s: string): HTMLElement => (face.querySelector(s) ?? scene.querySelector(s))!;
const bar = $('.d-bar'), num = $('.d-num b'), word = $('.d-word b'), more = $('.d-word small'), label = $('.d-label'), go = $('.d-go'), room = (k: string): HTMLElement => $(`[data-l=${k}]`);

/** Where the bar is heading, from where, and how long it takes: the browser moves it even while the page is busy. */
let from = 0, to = 0, t0 = 0, dur = 1; const at = (): number => from + (to - from) * (1 - (1 - Math.min(1, (now() - t0) / dur)) ** 2);
function head(p: number, ms: number): void {
  p = Math.min(1, p); if (p <= to + 0.0005) return; from = at(); to = p; t0 = now(); dur = ms;
  for (const e of [face, scene]) { e.style.setProperty('--ms', `${Math.round(ms)}ms`); e.style.setProperty('--p', p.toFixed(4)); }
}
const first = Math.floor(Math.random() * LABELS.length); let turn = 0;
function plaque(): void { label.classList.remove('in'); setTimeout(() => { label.textContent = LABELS[(first + turn++ * 3) % LABELS.length][L]; label.classList.add('in'); }, turn ? 260 : 0); }
const tell = (w: DoorWord, n?: string): void => { const s = say(WORDS[w], n); if (word.textContent !== s) word.textContent = s; };

// ---------------------------------------------------------------- what is fetched
const isleOf = (path: string): string => /^islands\/(\w+)\.\w+$/.exec(path)?.[1] ?? '';
const rank = (f: DoorFile): number => (f[3] === 'core' ? 0 : f[0].startsWith('islands/') ? 1 + ids.indexOf(isleOf(f[0])) / 99 : f[4] === level ? 2 : 3);
const queue: DoorFile[] = [...(window.__files ?? [])].sort((a, b) => rank(a) - rank(b)), files = new Map<string, Blob>(), total = queue.reduce((s, f) => s + f[2], 0) || 1;
let got = 0, left = queue.length, coreLeft = 0, trouble = 0, old = false, gone = false, inside = false, ready = false, working = false;
let coreDone!: () => void, allDone!: () => void, skip!: () => void; const core = new Promise<void>((r) => { coreDone = r; }), all = new Promise<void>((r) => { allDone = r; }), skipped = new Promise<void>((r) => { skip = r; });
const PICTURE = /\.(webp|png|jpe?g|svg)$/, isCore = (f: DoorFile): boolean => f[3] === 'core', born = now(); let coreAt = born, allAt = born;
/** share of the way that is fetching; the rest is the game getting ready. Learnt from the last visit. */
const past = read('vitrine.door'), share = Math.max(0.15, Math.min(0.8, past.f && past.w ? past.f / (past.f + past.w) : 0.5));

/** seconds without a single byte, from any of them; seconds in which the page itself was busy do not count */
let quiet = 0; const giveUp = new Set<() => void>(); setInterval(() => { if (left && ++quiet > 15) { quiet = 0; for (const f of [...giveUp]) f(); } }, 1000);
async function bring(f: DoorFile): Promise<void> {
  const [path, raw, wire, kind, lvl] = f, picture = PICTURE.test(path); let mine = 0; const add = (x: number): void => { got += x - mine; mine = x; };
  for (let n = 0; ; n++) {
    const stop = new AbortController(), end = (): void => stop.abort(); giveUp.add(end);
    try {
      const r = await fetch(path, { signal: stop.signal, priority: isCore(f) ? 'high' : 'low' } as RequestInit); quiet = 0;
      if (r.status === 404 && isCore(f)) { await stale(); return; }
      if (r.status === 404) { missing(path); break; } if (!r.ok) throw new Error(String(r.status));
      const parts: Uint8Array<ArrayBuffer>[] = [], rd = r.body!.getReader(); let len = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; quiet = 0; len += value.length; if (picture) parts.push(value); add(Math.min(1, len / raw) * wire); if (!working) tell(kind, lvl); }
      if (picture) { const b = new Blob(parts, { type: r.headers.get('content-type')?.split(';')[0] || 'image/webp' }); files.set(path, b); hang(path, URL.createObjectURL(b)); }
      trouble = 0; break;
    } catch { add(0); trouble++; if (!isCore(f) && n >= 3) { missing(path); break; } await wait([500, 1500, 4000, 8000][Math.min(n, 3)] * (0.8 + Math.random() * 0.4)); }
    finally { giveUp.delete(end); }
  }
  add(wire); left--; if (isCore(f) && --coreLeft === 0) { performance.mark('door core'); coreAt = now(); coreDone(); } if (!left) { performance.mark('door all'); allAt = now(); allDone(); }
}
/** The page is older than the files on the server: get it anew, but not again and again. */
async function stale(): Promise<void> {
  try { const k = 'vitrine.rescued', t = Date.now(); if (t - (+(sessionStorage.getItem(k) ?? 0) || 0) > 60000) { sessionStorage.setItem(k, String(t)); await fetch(location.href, { cache: 'reload' }).catch(() => {}); location.reload(); } } catch { /* no storage: ask by hand */ }
  old = true; await new Promise(() => {});
}
/** Islands light up in the order of the map, each when its picture has come and all before it are lit; one that never comes is not waited for. The path to it lights with it. */
const come = new Map<string, string>(ids.map((k) => [k, ''])); let lighting = false;
function hang(path: string, url: string): void { const id = isleOf(path); if (!come.has(id)) return; const i = new Image(), put = (): void => { come.set(id, url); void light(); }; i.src = url; i.decode().then(put, () => missing(path)); }
const missing = (path: string): void => { const id = isleOf(path); if (come.has(id)) { come.set(id, '-'); void light(); } };
async function light(): Promise<void> {
  if (lighting) return; lighting = true;
  for (const [id, url] of come) { if (!url) break; come.delete(id); if (url !== '-') { (room(id).querySelector('b') as HTMLElement).style.backgroundImage = `url("${url}")`; room(id).classList.add('pic'); } room(id).classList.add('on'); scene.querySelector(`[data-i="${ids.indexOf(id)}"]`)?.classList.add('on'); await wait(calm || held !== null ? 0 : 130); }
  lighting = false;
}
/** First what the game needs to start, then all the rest at once: the browser brings it in even while the game is busy building. */
async function fetchAll(): Promise<void> { coreLeft = queue.filter(isCore).length; if (!coreLeft) coreDone(); if (!left) allDone(); for (const k of ids) if (queue.length && !queue.some((f) => isleOf(f[0]) === k)) missing(`islands/${k}.webp`); for (const f of queue) if (isCore(f)) void bring(f); await core; for (const f of queue) if (!isCore(f)) void bring(f); }

// ---------------------------------------------------------------- the clockwork
let done = 0, next = 0, since = 0, span = 1;
/** how far all in all: what has come over the line, and what the game has made of it */
const far = (): number => (left ? got / total : 1) * share + (done + (next - done) * Math.min(1, (now() - since) / span)) * (1 - share);
const MB = (b: number): string => (b / 1e6).toLocaleString(L ? 'no' : 'en', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), amount = (a: number, b: number): string => SAY.of[L].replace('{a}', MB(a)).replace('{b}', MB(b));
function button(a: string, b: string, on: () => void): void { go.hidden = false; go.onclick = on; go.firstElementChild!.textContent = a; go.lastElementChild!.textContent = b; }
/** nothing has moved for a minute and a half: the dragon sits down on a claw and sleeps until something does */ let best = 0, still = now(), asleep = false;
function nap(on: boolean): void { if (on === asleep) return; asleep = on; const f = face.querySelector('.d-fly'); f?.classList.add('going'); setTimeout(() => { f?.classList.toggle('asleep', on); f?.classList.remove('going'); }, 450); }
function look(): void {
  if (gone || inside) return; const n = String(Math.min(99, Math.floor(at() * 100))); if (num.textContent !== n) { num.textContent = n; bar.setAttribute('aria-valuenow', n); }
  if (left) {
    head(Math.min(0.97, far()), 420); const age = now() - born, rest = (total - got) / Math.max(0.001, got / Math.max(1, age));
    more.textContent = trouble > 2 || old ? SAY.trouble[L] : age > 9000 && rest > 9000 ? SAY.slow[L] : amount(got, total);
    if (coreLeft ? old || trouble > 7 : ready && (rest > 2000 || trouble > 2)) { if (coreLeft) button(SAY.again[L], '', () => location.reload()); else button(SAY.enter[L], SAY.enterSub[L], skip); }
  } else more.textContent = '';
  if (to > best) { best = to; still = now(); nap(false); } else if (now() - still > 90000) nap(true);
  setTimeout(look, 120);
}
const drawn = (): Promise<void> => new Promise((r) => { const t = setTimeout(r, 120); requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(t); r(); })); });

const door: Door = {
  core, all, files, get gone() { return gone; },
  async work(p, w, till = p, name) { if (gone) return; performance.mark(`door ${w}`); working = true; tell(w, name); done = p; next = till; since = now(); span = 1 + 9000 * (till - p); head(left ? far() : share + till * (1 - share), left ? 420 : Math.max(420, span)); await drawn(); },
  async open() {
    if (gone) return; performance.mark('door ready'); ready = true; working = false; done = next = 1; const w = now(); if (left) await Promise.race([all, skipped]);
    if (!left) try { localStorage.setItem('vitrine.door', JSON.stringify({ f: Math.round(allAt - born), w: Math.round(Math.max(300, w - coreAt)) })); } catch { /* next time then */ }
    performance.mark('door open'); inside = true; tell('lamp'); more.textContent = ''; go.hidden = true; num.textContent = '100'; to = 0; head(1, 380); await wait(calm ? 200 : 430);
    // to the island that comes alive behind it, and into the clouds before it
    const r = room(level).getBoundingClientRect(), set = $('.d-set'), b = set.getBoundingClientRect(); set.style.transformOrigin = `${r.left + r.width / 2 - b.left}px ${r.top + r.height / 2 - b.top}px`;
    for (const e of [face, scene]) e.classList.add('opening'); await wait(calm ? 200 : 1080);
  },
  close() { if (gone) return; gone = inside = true; removeEventListener('resize', size); face.remove(); scene.classList.add('away'); setTimeout(() => scene.remove(), calm ? 450 : 900); },
};
window.__door = door;

/** tools and shortcuts for ourselves go straight in; `?door=0.4` holds the screen still to be looked at */
if (held === null && ['shot', 'level', 'lab', 'page', 'swarm'].some((k) => q.has(k))) { gone = true; coreDone(); allDone(); }
else {
  size(); addEventListener('resize', size); const ui = doc.getElementById('ui')!; ui.before(scene); ui.after(face);
  // the words come together with their own letters, or without them after a moment
  const show = (): void => { face.classList.add('read'); }; setTimeout(show, 900); Promise.all(['560 16px "M PLUS 1 Variable"', '400 16px "Kaisei Tokumin"', '400 16px "Dela Gothic One"'].map((f) => doc.fonts.load(f))).then(show, show);
  plaque(); setInterval(() => { if (!gone && !inside) plaque(); }, 5200);
  if (held !== null) {
    const p = +held; skip(); tell(p < 0.3 ? 'islands' : p < 0.6 ? 'level' : p < 0.95 ? 'place' : 'lamp', 'mill'); more.textContent = p < 0.6 ? amount(p * 5e6, 3e6) : ''; head(p, 1); num.textContent = String(Math.round(p * 100)); if (q.has('slow')) button(SAY.enter[L], SAY.enterSub[L], () => {});
    ids.slice(0, Math.round(p * 20)).forEach((k) => hang(`islands/${k}.webp`, `islands/${k}.webp`)); if (q.has('nap')) nap(true); if (p >= 1) setTimeout(() => { for (const e of [face, scene]) e.classList.add('opening'); }, 600);
  } else { void fetchAll(); look(); }
}
