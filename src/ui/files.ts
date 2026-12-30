/**
 * The pictures under public/, by their path there: `fileUrl('previews/cove.webp')`. What the loading screen (src/door) has fetched stays in memory, so no page of the
 * interface waits for the line and nothing is lost when a new release replaces the files on the server. What it could not get comes the ordinary way.
 */
const urls = new Map<string, string>(), kept: HTMLImageElement[] = [], shown = new Set<string>();
const blob = (path: string): Blob | undefined => (typeof window === 'undefined' ? undefined : window.__door?.files.get(path));

export function fileUrl(path: string): string {
  const old = urls.get(path); if (old) return old; const b = blob(path);
  if (!b) return new URL(`${import.meta.env.BASE_URL}${path}`, document.baseURI).href;   // absolute: a relative address inside a CSS variable is read from the stylesheet's folder
  const u = URL.createObjectURL(b); urls.set(path, u); return u;
}
/** in memory and unpacked: can be shown in this very frame */
export const fileReady = (path: string): boolean => shown.has(path);
const asked = new Map<string, Promise<boolean>>();
/** a finished build knows its own files: nobody has to ask the server for one that was never made */ const unmade = (path: string): boolean => { const all = typeof window === 'undefined' ? undefined : window.__files; return !!all?.length && !all.some((f) => f[0] === path); };
/** Fetch (if need be) and unpack one picture. False when there is no such file. */
export function wantFile(path: string): Promise<boolean> {
  let p = asked.get(path); if (p) return p; if (unmade(path)) return Promise.resolve(false);
  p = new Promise((ok) => { const i = new Image(); i.decoding = 'async'; i.onload = () => { const done = (): void => { if (i.naturalWidth < 2) { ok(false); return; } shown.add(path); kept.push(i); ok(true); }; i.decode().then(done, done); }; i.onerror = () => { asked.delete(path); ok(false); }; i.src = fileUrl(path); });
  asked.set(path, p); return p;
}
/** Unpack everything the loading screen has brought, a few at a time. */
export async function unpackFiles(progress: (p: number) => void = () => {}): Promise<void> {
  const all = [...(window.__door?.files.keys() ?? [])]; let n = 0; const next = async (): Promise<void> => { for (let k = all.pop(); k; k = all.pop()) { await wantFile(k); progress(++n / (n + all.length)); } }; await Promise.all([next(), next(), next(), next()]);
}
