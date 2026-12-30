/** Small formatting helpers for content strings. Numbers live in one place; both languages stay in sync with the balance. */
import type { L } from '@/core/i18n';

/** Decimal comma in Norwegian, no trailing zeros. */
export const num = (v: number, digits = 1): L => { const s = String(Number(v.toFixed(digits))); return { en: s, no: s.replace('.', ',') }; };
export const pct = (v: number): string => `${Math.round(v * 100)}`;
/** Fill `{x}` placeholders in both languages at module load. Values may be L. */
export function fill(t: L, vars: Record<string, number | string | L>): L {
  const f = (s: string, k: 'en' | 'no'): string => s.replace(/\{(\w+)\}/g, (m, key: string) => {
    const v = vars[key]; if (v === undefined) return m;
    return typeof v === 'number' ? num(v)[k] : typeof v === 'string' ? v : v[k];
  });
  return { en: f(t.en, 'en'), no: f(t.no, 'no') };
}
export const l = (en: string, no: string): L => ({ en, no });
