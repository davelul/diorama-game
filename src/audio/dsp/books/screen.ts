/** The interface. */
import { ad, add, buf, crackle, line, ring, svf, swell } from '../core';
import { J, N, c, wood, button, thud, FREE, type SfxSpec } from './kit';

export const book: Record<string, SfxSpec> = {
  /* ------------------------------------------------------------ interface: felt, brass, paper */
  ui_hover: { n: 4, lufs: -40, win: 0.1, limit: [0.03, 3], make(sr, r) { const x = buf(0.06, sr); ring(x, sr, 0, J(r, [[1150, 0.5, 0.02], [1900, 0.25, 0.012]], 40), 0.4, 0.0005); add(x, N(0.03, sr, r, 'lp', c(2400), 0.7, ad(0.002, 0.02)), 0.2); return x; } },
  ui_click: { n: 4, lufs: -29, win: 0.1, limit: FREE, make(sr, r) { const x = buf(0.13, sr); wood(x, sr, 0, r, 640, 1, 0.045, 0.0003); ring(x, sr, 0.028, J(r, [[2150, 0.3, 0.03], [3600, 0.2, 0.02]], 20), 0.35, 0.00008); return x; } },
  ui_open: { n: 2, lufs: -28, limit: FREE, make(sr, r) { const x = buf(0.46, sr); add(x, N(0.3, sr, r, 'bp', line([0, 480], [0.26, 1500]), 0.9, swell(0.12, 0.05, 0.12)), 0.6); wood(x, sr, 0.27, r, 420, 1, 0.07); button(x, sr, 0.29, r, 1760, 0.25, 0.14); return x; } },
  ui_close: { n: 2, lufs: -28, limit: FREE, make(sr, r) { const x = buf(0.4, sr); add(x, N(0.22, sr, r, 'bp', line([0, 1300], [0.2, 460]), 0.9, swell(0.05, 0.06, 0.1)), 0.6); wood(x, sr, 0.19, r, 300, 1.2, 0.09, 0.0006); return x; } },
  ui_stamp: { n: 3, lufs: -20, limit: FREE, make(sr, r) { const x = buf(0.42, sr); thud(x, sr, 0, 190, 78, 0.16, 0.95, 0.012); wood(x, sr, 0, r, 240, 1, 0.08, 0.0008); add(x, N(0.09, sr, r, 'lp', c(2600), 0.7, ad(0.001, 0.05)), 0.5); add(x, N(0.12, sr, r, 'bp', c(3600), 0.8, swell(0.03, 0.02, 0.06)), 0.12, Math.round(0.17 * sr)); return x; } },
  ui_denied: { n: 2, lufs: -24, limit: FREE, make(sr, r) { const x = buf(0.32, sr); wood(x, sr, 0, r, 250, 1, 0.07, 0.0012); wood(x, sr, 0.105, r, 208, 1.1, 0.08, 0.0012); return x; } },
  ui_dial: { n: 5, lufs: -31, win: 0.1, limit: [0.02, 4], make(sr, r) { const x = buf(0.06, sr); ring(x, sr, 0, J(r, [[2250, 0.5, 0.025], [3700, 0.3, 0.016], [780, 0.4, 0.025]], 25), 0.45, 0.0001); return x; } },
  ui_page: { n: 3, lufs: -30, limit: FREE, make(sr, r) { const x = N(0.34, sr, r, 'bp', line([0, 1400], [0.14, 4200], [0.34, 2000]), 0.8, swell(0.1, 0.04, 0.18)); const w = swell(0.1, 0.05, 0.15); add(x, svf(crackle(x.length, sr, r, (t) => 300 * w(t)), sr, 'bp', c(3000), 1), 0.5); return x; } },
  ui_pin: { n: 3, lufs: -26, limit: FREE, make(sr, r) { const x = buf(0.24, sr); ring(x, sr, 0, J(r, [[4100, 0.4, 0.1], [6300, 0.2, 0.06]], 40), 0.16, 0.00005); add(x, N(0.05, sr, r, 'lp', c(1500), 0.8, ad(0.002, 0.04)), 0.7, Math.round(0.01 * sr)); thud(x, sr, 0.012, 240, 130, 0.07, 0.6, 0.01); return x; } },
  ui_switch: { n: 2, lufs: -28, win: 0.1, limit: FREE, make(sr, r) { const x = buf(0.14, sr); ring(x, sr, 0, J(r, [[1700, 0.5, 0.03], [2900, 0.4, 0.02], [690, 0.4, 0.03]], 20), 0.5, 0.00008); ring(x, sr, 0.03, J(r, [[2300, 0.4, 0.03], [3900, 0.3, 0.02]], 20), 0.4, 0.00008); return x; } },
  ui_card: { n: 3, lufs: -29, limit: FREE, make(sr, r) { const x = N(0.18, sr, r, 'bp', line([0, 1800], [0.1, 3400]), 0.8, swell(0.05, 0.02, 0.07)); add(x, N(0.05, sr, r, 'lp', c(1400), 0.8, ad(0.001, 0.04)), 0.8, Math.round(0.09 * sr)); return x; } },
  ui_lock: { n: 2, lufs: -24, limit: FREE, make(sr, r) { const x = buf(0.6, sr); ring(x, sr, 0, J(r, [[980, 0.5, 0.08], [1890, 0.4, 0.06], [3200, 0.3, 0.04]], 15), 0.5, 0.0001); wood(x, sr, 0.12, r, 330, 1.1, 0.09); ring(x, sr, 0.12, [[1320, 0.4, 0.4], [3580, 0.2, 0.2]], 0.3, 0.0001); return x; } },
};
