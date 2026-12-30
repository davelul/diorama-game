/**
 * Which build of the game this page is, and how it becomes the newest one.
 * GitHub Pages serves files that browsers keep for ten minutes, and a new release takes the old chunks away. So a page may be old without knowing it, or miss a
 * piece it never fetched. Nothing here is needed to play alone: every question to the network has a time limit, and no answer means "carry on".
 */
export interface Release { /** time of the build, ISO 8601, or 'dev' */ build: string; /** hash of everything that decides who may play together */ rules: string }
declare const __RELEASE__: Release | undefined;
export const RELEASE: Release = typeof __RELEASE__ === 'undefined' ? { build: 'dev', rules: 'dev' } : __RELEASE__;
const TRIED = 'vitrine.refreshed';

/** The release on the server, or null when it cannot be told (offline, development, slow line). */
export async function newestRelease(ms = 2500): Promise<Release | null> {
  if (RELEASE.build === 'dev' || typeof fetch === 'undefined') return null;
  try {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), ms), r = await fetch(new URL('version.json?t=' + Date.now(), document.baseURI), { cache: 'no-store', signal: stop.signal });
    const v = r.ok ? ((await r.json()) as Partial<Release>) : null; clearTimeout(t); return v && typeof v.build === 'string' && typeof v.rules === 'string' ? { build: v.build, rules: v.rules } : null;
  } catch { return null; }
}
export const isOld = (r: Release | null): boolean => !!r && r.build !== RELEASE.build && r.build > RELEASE.build;
/** Fetch the page anew past every cache, then reload it at the same address. False when that has just been tried for the same release: never go round in circles. */
/** `asked`: the player pressed a button, so do it in any case. */
export async function refresh(to: Release | null = null, asked = false): Promise<boolean> {
  const mark = to?.build ?? 'any'; if (!asked) try { const [m, t] = JSON.parse(sessionStorage.getItem(TRIED) ?? '["",0]') as [string, number]; if (m === mark && Date.now() - t < 120000) return false; sessionStorage.setItem(TRIED, JSON.stringify([mark, Date.now()])); } catch { return false; }
  try { const stop = new AbortController(); setTimeout(() => stop.abort(), 4000); await fetch(location.href, { cache: 'reload', signal: stop.signal }); } catch { /* the reload asks again */ }
  location.reload(); return true;
}
/** Before anything else is loaded: whoever comes through a friend's link should have what the friend has. Resolves false when the page is on its way out. */
export async function freshEnough(): Promise<boolean> { const r = await newestRelease(); return !(isOld(r) && (await refresh(r))); }
/** Knows whether a newer release is out. Asks now, when the player comes back to the page, and every quarter of an hour. */
export class ReleaseWatch {
  newer: Release | null = null; private asked = 0;
  /** `missing`: a piece of the game could not be fetched because a newer release has replaced it */
  constructor(private readonly found: (r: Release) => void, private readonly missing: (r: Release) => void) {
    if (RELEASE.build === 'dev') return; void this.ask(); setInterval(() => { if (!document.hidden) void this.ask(); }, 900000); addEventListener('focus', () => { if (Date.now() - this.asked > 300000) void this.ask(); });
    addEventListener('vite:preloadError', () => { void newestRelease(5000).then((r) => { if (isOld(r)) this.missing(r!); }); });
  }
  async ask(): Promise<Release | null> { this.asked = Date.now(); const r = await newestRelease(); if (isOld(r) && this.newer?.build !== r!.build) { this.newer = r; this.found(r!); } return this.newer; }
}
