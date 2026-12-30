/** Size of the letters by window and setting. The page's loading screen uses the same measure, so that nothing moves when the game takes over. */
export function rootSize(w: number, h: number, uiScale: number): { rem: number; base: number } {
  const auto = w >= 2500 && h >= 1300 ? 1.5 : w >= 1880 && h >= 1000 ? 1.3 : w >= 1560 && h >= 840 ? 1.1 : w <= h ? Math.round(Math.max(0.8, Math.min(1, w / 440)) * 50) / 50 : Math.round(Math.max(0.82, Math.min(1, h / 620, w / 1080)) * 50) / 50;
  const base = 16 * auto; return { base, rem: Math.max(Math.min(base, base * uiScale), Math.min(base * uiScale, w / 22.5, h / 26, w > h ? base * w / 622 : 99)) };
}
