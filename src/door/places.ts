/** Where the twelve islands hang in the sky: the same on the loading page (door.ts, written into index.html) and on the map (ui/screens/cabinet.ts), so that whoever has waited for them finds them again. Nothing else may be imported here. */
/** middle of the picture and its width, in per cent of the sky they hang in (docs/round4/world.md 5.4). The far row hangs higher and is smaller. */
export const PLACES: Readonly<Record<string, readonly [x: number, y: number, w: number]>> = {
  cove: [12, 82, 20], mill: [36, 86, 19], stave: [61, 82, 19], aurora: [86, 75, 18], garden: [84, 51, 17], temple: [60, 57, 17], oasis: [36, 53, 17], raincity: [12, 57, 17], forge: [13, 27, 15], aquarium: [37, 24, 15], clouds: [62, 28, 15], workshop: [86, 18, 18],
};
/** height of an island's picture by its width */ export const TALL = 0.875;
/** The path of light from one island to the next, sagging a little in the middle. `sx`, `sy`: what one per cent is worth; `x0`, `y0`: where the sky begins. */
export function way(a: readonly number[], b: readonly number[], sx = 1, sy = 1, x0 = 0, y0 = 0): string {
  const n = (v: number): string => String(Math.round(v * 10) / 10), X = (v: number): string => n(x0 + v * sx), Y = (v: number): string => n(y0 + v * sy); return `M${X(a[0])} ${Y(a[1])}Q${X((a[0] + b[0]) / 2)} ${Y((a[1] + b[1]) / 2 + 6)} ${X(b[0])} ${Y(b[1])}`;
}
/** What stands behind the title page: the newest island one may go to and has not saved; when all are saved, the one played last. Known to the page before the game is there, so that it flies to the same one. `stars`: whoever has one has saved the island. */
export function homeOf(levels: Readonly<Record<string, { stars?: object } | undefined>> | undefined, last: string): string {
  const ids = Object.keys(PLACES), won = (id: string): boolean => Object.values(levels?.[id]?.stars ?? {}).some((n) => Number(n) > 0), n = ids.filter(won).length, top = n + (n >= 2 ? 1 : 0);
  return ids.filter((id, i) => i <= top && !won(id)).pop() ?? (ids.includes(last) ? last : ids[0]);
}
