/** Keep the screen on while a game is going: whoever plays with a controller, or waits for a wave, touches neither mouse nor glass. */
interface Lock { release(): Promise<void>; addEventListener(t: 'release', f: () => void): void }
let lock: Lock | null = null, want = false, asking = false;
async function ask(): Promise<void> {
  const w = (navigator as { wakeLock?: { request(k: 'screen'): Promise<Lock> } }).wakeLock; if (!w || lock || asking || !want || document.hidden) return; asking = true;
  try { const l = await w.request('screen'); if (!want) void l.release(); else { lock = l; l.addEventListener('release', () => { lock = null; }); } } catch { /* battery saver says no */ } finally { asking = false; }
}
export function keepAwake(on: boolean): void { if (on === want) return; want = on; if (on) void ask(); else { void lock?.release().catch(() => {}); lock = null; } }
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden) void ask(); });   // browsers let go of it when the page is hidden
