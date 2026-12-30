/** One physical press does one thing, however many actions its key is bound to. */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const win = new EventTarget(); const pads: { index: number; id: string; connected: boolean; axes: number[]; buttons: { pressed: boolean; value: number }[] }[] = [];
vi.stubGlobal('window', win); vi.stubGlobal('document', Object.assign(new EventTarget(), { hidden: false })); vi.stubGlobal('navigator', { language: 'en', getGamepads: () => pads }); vi.stubGlobal('innerWidth', 1280);
const { DEFAULT_BINDS, InputManager } = await import('../src/core/input');
type Input = InstanceType<typeof InputManager>;

const send = (t: string, code: string, mod: object = {}): void => { win.dispatchEvent(Object.assign(new Event(t, { cancelable: true }), { code, repeat: false, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...mod })); };
const key = (code: string): void => { send('keydown', code); send('keyup', code); };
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
  it('a key let go while Ctrl is down is let go', () => { const g = rig(); send('keydown', 'KeyW'); g.input.update(0.033); expect(g.input.move(0, 0).mz).toBeLessThan(0); send('keyup', 'KeyW', { ctrlKey: true }); g.input.update(0.033); expect(g.input.move(0, 0).mz).toBeCloseTo(0); g.input.dispose(); });
  it('no default key is a browser shortcut in disguise', () => { for (const b of Object.values(DEFAULT_BINDS)) for (const c of Object.values(b).flat()) expect(c).not.toMatch(/^(Control|Alt|Meta)/); });
  it('a pad that dies lets go of everything', () => { pads.push({ index: 0, id: 'pad', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })) }); const g = rig(); const lost: number[] = []; g.input.onPadLost = (i) => lost.push(i); pads[0].buttons[0] = { pressed: true, value: 1 }; g.input.update(0.033); expect(g.input.held(0, 'interact')).toBe(true); const gone = pads.pop(); win.dispatchEvent(Object.assign(new Event('gamepaddisconnected'), { gamepad: gone })); g.input.update(0.033); expect([g.input.held(0, 'interact'), lost]).toEqual([false, [0]]); g.input.dispose(); });
});
describe('changing keys', () => {
  const all = (i: Input, sc: 'solo' | 'left' | 'right'): void => { for (const k in DEFAULT_BINDS[sc]) if (DEFAULT_BINDS[sc][k as 'dash'].length) expect(i.binds[sc][k as 'dash'].length, `${sc} ${k}`).toBeGreaterThan(0); };
  it('Escape gives the capture nothing, and nothing changes nothing', () => { const g = rig(); const got: string[] = []; g.input.captureKey((c) => got.push(c)); key('Escape'); expect(got).toEqual(['']); g.input.setBind('solo', 'dash', got[0]); expect(g.input.binds).toEqual(DEFAULT_BINDS); g.input.dispose(); });
  it('a stolen key is traded, so every action can still be done', () => { const g = rig(); g.input.setBind('solo', 'q', 'KeyR'); expect([g.input.binds.solo.q, g.input.binds.solo.r]).toEqual([['KeyR'], ['KeyQ']]); g.input.setBind('solo', 'dash', 'KeyE'); g.input.setBind('solo', 'up', 'Enter'); all(g.input, 'solo'); expect(g.input.binds.solo.confirm).toContain('Enter'); g.input.dispose(); });
  it('two on one keyboard never share a key', () => { const g = rig(), b = g.input.binds; g.input.setBind('left', 'q', 'Comma'); g.input.setBind('right', 'interact', 'KeyE'); g.input.setBind('right', 'up', 'KeyW'); all(g.input, 'left'); all(g.input, 'right'); const L = new Set(Object.values(b.left).flat()); for (const c of Object.values(b.right).flat()) if (c !== 'Escape') expect(L.has(c), c).toBe(false); g.input.dispose(); });
  it('a save with holes or nonsense in it is mended', () => { const g = rig(); g.input.loadBinds({ solo: { dash: [], q: ['KeyV'], r: 'KeyB', up: [3, null], nonsense: ['KeyL'] }, right: { dash: ['ShiftRight', 'ControlRight'] }, extra: {} }); all(g.input, 'solo'); expect(g.input.binds.solo).toMatchObject({ dash: DEFAULT_BINDS.solo.dash, q: ['KeyV'], r: ['KeyR'], up: DEFAULT_BINDS.solo.up }); expect(g.input.binds.right.dash).toEqual(['ShiftRight']); expect('nonsense' in g.input.binds.solo).toBe(false); g.input.loadBinds({}); expect(g.input.binds).toEqual(DEFAULT_BINDS); g.input.dispose(); });
});
const newPad = (index: number) => { const p = { index, id: 'pad', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })) }; pads.push(p); return p; };
describe('several at one screen', () => {
  beforeEach(() => { pads.length = 0; });
  it('the Enter that joins does nothing else, the next one confirms', () => {
    const { input } = rig(); input.menuMode = true; input.assign(0, { kind: 'kb', scheme: 'left' }); const nav: string[] = []; input.onNav = (n, slot) => nav.push(n + slot); input.onJoin = (d) => input.assign(1, d);
    const e = Object.assign(new Event('keydown', { cancelable: true }), { code: 'Enter', repeat: false, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false }); win.dispatchEvent(e); send('keyup', 'Enter'); input.update(0.033); expect([e.defaultPrevented, nav, input.slots[1]?.device]).toEqual([true, [], { kind: 'kb', scheme: 'right' }]); key('Enter'); input.update(0.033); expect(nav).toEqual(['confirm1']); input.dispose();
  });
  it('with pads only, the keyboard still works the pages and pauses, but moves nobody', () => { newPad(0); newPad(1); const g = rig(); g.input.assign(0, { kind: 'pad', index: 0 }); g.input.assign(1, { kind: 'pad', index: 1 }); send('keydown', 'KeyW'); g.input.update(0.033); expect(g.input.held(0, 'up')).toBe(false); key('Escape'); g.input.update(0.033); expect(g.paused).toBe(true); key('Escape'); g.input.update(0.033); expect([g.paused, g.input.device(0)]).toEqual([false, 'pad']); g.input.dispose(); });
  it('a pad steps through cards only while there are cards', () => { const p = newPad(0), g = rig(); const got: string[] = []; g.input.push((_s, a, down) => { if (down) got.push(a); return false; }); const right = (): void => { p.buttons[15] = { pressed: true, value: 1 }; g.input.update(0.033); p.buttons[15] = { pressed: false, value: 0 }; g.input.update(0.033); }; right(); expect(got).toEqual([]); g.input.stepping.add(0); right(); expect(got).toEqual(['right']); expect(g.input.held(0, 'right')).toBe(false); g.input.dispose(); });
  it('one with a hoop open does not stop the other from turning the camera', () => { const a = newPad(0), b = newPad(1), g = rig(); g.input.assign(0, { kind: 'pad', index: 0 }); g.input.assign(1, { kind: 'pad', index: 1 }); g.input.camLock.add(0); a.axes[2] = 1; g.input.update(0.033); expect(g.input.takeCamera().yaw).toBe(0); b.axes[2] = 1; g.input.update(0.033); expect(g.input.takeCamera().yaw).toBeGreaterThan(1); g.input.dispose(); });
  it('each player is shown the number keys that are theirs', () => { newPad(0); const g = rig(); expect(g.input.number(0, 1)).toBe('1'); g.input.assign(0, { kind: 'kb', scheme: 'left' }); g.input.assign(1, { kind: 'kb', scheme: 'right' }); expect([g.input.number(0, 10), g.input.number(1, 3)]).toEqual(['0', 'Num 3']); g.input.assign(1, { kind: 'pad', index: 0 }); expect(g.input.number(1, 3)).toBe(''); g.input.dispose(); });
  it('a held confirm ends when it is let go', () => { const g = rig(); g.input.menuMode = true; let up = 0; g.input.onNavUp = () => up++; send('keydown', 'Enter'); g.input.update(0.033); expect(up).toBe(0); send('keyup', 'Enter'); g.input.update(0.033); expect(up).toBe(1); g.input.dispose(); });
});
describe('photo mode', () => {
  it('the stage turns, tilts, pans and takes clicks while the panel has the keys', () => {
    const stage = Object.assign(new EventTarget(), { style: {}, contains: () => true }), input = new InputManager(stage as unknown as HTMLElement); const taps: number[] = []; input.onTap = (x) => taps.push(x); input.menuMode = true;
    const p = (t: string, x: number, y: number, button = 0): void => { const e = Object.assign(new Event(t), { pointerId: 1, pointerType: 'mouse', clientX: x, clientY: y, button }); (t === 'pointerdown' ? stage : win).dispatchEvent(e); };
    const drag = (b = 0): ReturnType<Input['takeCamera']> => { p('pointerdown', 100, 100, b); p('pointermove', 140, 130); p('pointermove', 180, 160); p('pointerup', 180, 160); return input.takeCamera(); };
    expect(drag()).toEqual({ yaw: 0, zoom: 1, pitch: 0, px: 0, py: 0 }); input.freeCam = true; const a = drag(); expect(a.yaw).toBeLessThan(-10); expect(a.pitch).toBeGreaterThan(5); expect(a.px).toBe(0); expect(drag(2)).toMatchObject({ yaw: 0, px: 80, py: 60 }); expect(taps).toEqual([]); p('pointerdown', 50, 50); p('pointerup', 50, 50); expect(taps).toEqual([50]); input.dispose();
  });
});
