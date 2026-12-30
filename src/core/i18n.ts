/** Two first-class languages. Every user-facing string is an `L`. */
export interface L { en: string; no: string }
export type Lang = 'en' | 'no';

let lang: Lang = (() => {
  try {
    const s = localStorage.getItem('vitrine.lang');
    if (s === 'en' || s === 'no') return s;
  } catch { /* storage may be unavailable */ }
  const n = typeof navigator !== 'undefined' ? navigator.language.toLowerCase() : 'en';
  return /^(no|nb|nn)/.test(n) ? 'no' : 'en';
})();
const subs = new Set<() => void>();

export const getLang = (): Lang => lang;
export function setLang(l: Lang): void {
  lang = l;
  try { localStorage.setItem('vitrine.lang', l); } catch { /* ignore */ }
  subs.forEach((f) => f());
}
export function onLang(f: () => void): () => void { subs.add(f); return () => subs.delete(f); }
/** Translate. `{x}` placeholders are filled from `vars`. */
export function tr(s: L, vars?: Record<string, string | number>): string {
  let out = s[lang];
  if (vars) for (const k in vars) out = out.replaceAll(`{${k}}`, String(vars[k]));
  return out;
}
