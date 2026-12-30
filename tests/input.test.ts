/** One physical press does one thing, however many actions its key is bound to. */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const win = new EventTarget(); const pads: { index: number; id: string; connected: boolean; axes: number[]; buttons: { pressed: boolean; value: number }[] }[] = [];
vi.stubGlobal('window', win); vi.stubGlobal('document', Object.assign(new EventTarget(), { hidden: false })); vi.stubGlobal('navigator', { language: 'en', getGamepads: () => pads }); vi.stubGlobal('innerWidth', 1280);
const { InputManager } = await import('../src/core/input');
type Input = InstanceType<typeof InputManager>;

const key = (code: string): void => { for (const t of ['keydown', 'keyup']) win.dispatchEvent(Object.assign(new Event(t, { cancelable: true }), { code, repeat: false, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false })); };
const pad = (input: Input, b: number): void => { pads[0].buttons[b] = { pressed: true, value: 1 }; input.update(0.033); pads[0].buttons[b] = { pressed: false, value: 0 }; input.update(0.033); };

/** a game with a pause sign, wired the way UI and Hud do it */
function rig() {
  const input = new InputManager(Object.assign(new EventTarget(), { style: {} }) as unknown as HTMLElement); const s = { input, paused: false, opened: 0, hoop: false, dashed: 0 };
  const set = (v: boolean): void => { s.paused = v; if (v) s.opened++; input.menuMode = v; input.releaseAll(); };
  input.push((_i, a, down) => { if (!down) return false; if (a === 'pause') { set(true); return true; } if (a === 'dash') s.dashed++; return false; });
  input.push((_i, a, down) => { if (!s.hoop || !down) return false; if (a === 'cancel') { s.hoop = false; return true; } if (a === 'pause') { s.hoop = false; return false; } return false; });
  input.onNav = (n) => { if (n === 'back' || n === 'pause') set(false); }; return s;
}
describe('input', () => {
  beforeEach(() => { pads.length = 0; });
  for (const code of ['Escape', 'KeyP']) it(`${code} pauses, and the next ${code} resumes`, () => {
    const g = rig(); for (let i = 1; i <= 3; i++) { key(code); g.input.update(0.033); expect(g.paused).toBe(true); key(code); g.input.update(0.033); expect(g.paused).toBe(false); expect(g.opened).toBe(i); } g.input.dispose();
  });
  it('Start pauses and resumes', () => { pads.push({ index: 0, id: 'pad', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })) }); const g = rig(); pad(g.input, 9); expect(g.paused).toBe(true); pad(g.input, 9); expect(g.paused).toBe(false); g.input.dispose(); });
  it('Escape closes the hoop without pausing; P pauses at once', () => { const g = rig(); g.hoop = true; key('Escape'); g.input.update(0.033); expect([g.hoop, g.paused]).toEqual([false, false]); g.hoop = true; key('KeyP'); g.input.update(0.033); expect([g.hoop, g.paused]).toEqual([false, true]); g.input.dispose(); });
  it('B closes the hoop without dashing, and dashes otherwise', () => { pads.push({ index: 0, id: 'pad', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })) }); const g = rig(); g.hoop = true; pad(g.input, 1); expect([g.hoop, g.dashed]).toEqual([false, 0]); pad(g.input, 1); expect(g.dashed).toBe(1); g.input.dispose(); });
  it('two presses in one frame are two presses', () => { const g = rig(); key('Escape'); key('Escape'); g.input.update(0.033); expect([g.paused, g.opened]).toEqual([false, 1]); g.input.dispose(); });
});
