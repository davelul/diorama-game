/** The card that hangs beside a gate, in units: the view draws it (src/view/gates-signs.ts), the interface keeps clear of it (src/ui/hud/notes.ts). */
/** atlas pixels per unit */
export const NOTICE_PX = 93;
/** room for one pest with its count, atlas pixels */
export const noticeCell = (n: number): number => (n > 2 ? 126 : n > 1 ? 138 : 150);
export const noticeWidth = (n: number): number => (n * noticeCell(n) + 14) / NOTICE_PX;
export const NOTICE_H = 1.64;
/** How it hangs: it leans back a little to be read from the seats. Per unit down the card: down in the world, and toward the audience. */
export const NOTICE_DOWN = 0.86, NOTICE_LEAN = 0.51;
