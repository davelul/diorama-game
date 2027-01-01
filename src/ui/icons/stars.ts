/** What one buys for stars, by the `icon` field in src/content/workbench.ts. */
import { p, k, s, c, b } from './pen';

export const art: Record<string, string> = {
  glue: b('M17 18h14l3 6v19H14V24Z') + p('M20 18v-5l4-9 4 9v5') + p('M14 30h20M14 37h20') + k('M18 33h12'),
  purse: b('M9 20c-6 8-6 22 5 22h20c11 0 11-14 5-22Z') + p('M10 20c2-7 7-10 14-10s12 3 14 10Z') + c(21, 8, 2.4) + c(27, 8, 2.4) + k('M11 26c-2 5-1 11 3 13') + s('M24 27l1.600 3.900 3.900 1.600-3.900 1.600L24 38l-1.600-3.900-3.900-1.600 3.900-1.600Z'),
  magnet: b('M8 8h9v17a7 7 0 0 0 14 0V8h9v17a16 16 0 0 1-32 0Z') + p('M8 16h9M31 16h9') + k('M12 28a13 13 0 0 0 9 9') + p('M22 5l2 4 2-4'),
  screwdriver: b('M30 5l13 13-6 6c-5 1-9-3-8-8-5-1-5-6-3-7Z') + p('M29 19 10 38') + s('M13 38l-7 6 0-3 4-6Z') + k('M33 9l6 6M30 13l5 5'),
  receipt: b('M12 5l4 3 4-3 4 3 4-3 4 3 4-3v38l-4-3-4 3-4-3-4 3-4-3-4 3Z') + p('M17 16h14M17 23h14M17 30h7M28 30h3'),
  dice: b('M6 18 20 11l14 7v16l-14 7-14-7Z') + p('M6 18l14 7 14-7M20 25v16') + c(20, 18, 1.8, 's') + c(11, 26, 1.7, 's') + c(15, 33, 1.7, 's') + c(27, 31, 1.7, 's') + p('M36 6c4 1 7 4 7 9M43 15l-3-2M43 15l2-3'),
  clover: b('M24 23c-9 2-14-2-13-7 1-4 5-5 8-3-1-4 1-8 5-8s6 4 5 8c3-2 7-1 8 3 1 5-4 9-13 7Z') + b('M24 23c-8-2-14 1-14 6 0 4 5 6 9 3 0 0 3-2 5-9ZM24 23c8-2 14 1 14 6 0 4-5 6-9 3 0 0-3-2-5-9Z') + p('M24 23c0 9 1 15 6 21') + k('M24 9v11M14 16l7 4M34 16l-7 4'),
};
export const tint: Record<string, string> = {
  glue: 'r', purse: 'p|y', magnet: 'r', screwdriver: 'y', dice: 'w', clover: 'g',
};
