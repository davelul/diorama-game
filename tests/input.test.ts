/** One physical press does one thing, however many actions its key is bound to. */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const win = new EventTarget(); const pads: { index: number; id: string; connected: boolean; axes: number[]; buttons: { pressed: boolean; value: number }[] }[] = [];
vi.stubGlobal('window', win); vi.stubGlobal('document', Object.assign(new EventTarget(), { hidden: false })); vi.stubGlobal('navigator', { language: 'en', getGamepads: () => pads }); vi.stubGlobal('innerWidth', 1280);
const { DEFAULT_BINDS, InputManager, settleBinds } = await import('../src/core/input');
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
  it('Escape leads back from inside a line of text on a page, letters stay in the line', () => {
    const g = rig(), type = (code: string): void => { const e = Object.assign(new Event('keydown', { cancelable: true }), { code, repeat: false, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, isComposing: false }); Object.defineProperty(e, 'target', { value: { tagName: 'INPUT', type: 'text' } }); win.dispatchEvent(e); send('keyup', code); };
    key('Escape'); g.input.update(0.033); expect(g.paused).toBe(true); type('KeyP'); g.input.update(0.033); expect(g.paused).toBe(true); type('Escape'); g.input.update(0.033); expect(g.paused).toBe(false); g.input.dispose();
  });
  it('two presses in one frame are two presses', () => { const g = rig(); key('Escape'); key('Escape'); g.input.update(0.033); expect([g.paused, g.opened]).toEqual([false, 1]); g.input.dispose(); });
  it('a key let go while Ctrl is down is let go', () => { const g = rig(); send('keydown', 'KeyW'); g.input.update(0.033); expect(g.input.move(0, 0).mz).toBeLessThan(0); send('keyup', 'KeyW', { ctrlKey: true }); g.input.update(0.033); expect(g.input.move(0, 0).mz).toBeCloseTo(0); g.input.dispose(); });
  it('no default key is a browser shortcut in disguise', () => { for (const b of Object.values(DEFAULT_BINDS)) for (const c of Object.values(b).flat()) expect(c).not.toMatch(/^(Control|Alt|Meta)/); });
  it('a pad that dies lets go of everything', () => { pads.push({ index: 0, id: 'pad', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })) }); const g = rig(); const lost: number[] = []; g.input.onPadLost = (i) => lost.push(i); pads[0].buttons[0] = { pressed: true, value: 1 }; g.input.update(0.033); expect(g.input.held(0, 'interact')).toBe(true); const gone = pads.pop(); win.dispatchEvent(Object.assign(new Event('gamepaddisconnected'), { gamepad: gone })); g.input.update(0.033); expect([g.input.held(0, 'interact'), lost]).toEqual([false, [0]]); g.input.dispose(); });
});
describe('changing keys', () => {
  const all = (i: Input): void => { for (const k in DEFAULT_BINDS.solo) if (DEFAULT_BINDS.solo[k as 'dash'].length) expect(i.binds.solo[k as 'dash'].length, k).toBeGreaterThan(0); };
  it('Escape gives the capture nothing, and nothing changes nothing', () => { const g = rig(); const got: string[] = []; g.input.captureKey((c) => got.push(c)); key('Escape'); expect(got).toEqual(['']); g.input.setBind('solo', 'dash', got[0]); expect(g.input.binds).toEqual(DEFAULT_BINDS); g.input.dispose(); });
  it('a stolen key is traded, so every action can still be done', () => { const g = rig(); g.input.setBind('solo', 'b', 'KeyR'); expect([g.input.binds.solo.b, g.input.binds.solo.r]).toEqual([['KeyR'], ['KeyQ']]); g.input.setBind('solo', 'dash', 'KeyE'); g.input.setBind('solo', 'up', 'Enter'); all(g.input); expect(g.input.binds.solo.confirm).toContain('Enter'); g.input.dispose(); });
  it('a save with holes or nonsense in it is mended', () => { const g = rig(); g.input.loadBinds({ solo: { dash: [], b: ['KeyV'], r: 'KeyB', up: [3, null], nonsense: ['KeyL'] }, right: { dash: ['ShiftRight', 'ControlRight'] }, extra: {} }); all(g.input); expect(g.input.binds.solo).toMatchObject({ dash: DEFAULT_BINDS.solo.dash, b: ['KeyV'], auto: ['KeyN'], r: ['KeyR'], up: DEFAULT_BINDS.solo.up }); expect(Object.keys(g.input.binds)).toEqual(['solo']); expect('nonsense' in g.input.binds.solo).toBe(false); g.input.loadBinds({}); expect(g.input.binds).toEqual(DEFAULT_BINDS); g.input.dispose(); });
});
const newPad = (index: number) => { const p = { index, id: 'pad', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })) }; pads.push(p); return p; };
describe('one player, every device', () => {
  beforeEach(() => { pads.length = 0; });
  it('whichever device is used last is the one the player has, and any of two pads will do', () => { newPad(0); const b = newPad(1); const g = rig(); expect(g.input.device(0)).toBe('kbm'); b.axes[1] = -1; g.input.update(0.033); expect(g.input.device(0)).toBe('pad'); expect(g.input.move(0, 0).mz).toBeLessThan(0); b.axes[1] = 0; send('keydown', 'KeyW'); g.input.update(0.033); expect([g.input.device(0), g.input.held(0, 'up')]).toEqual(['kbm', true]); key('Escape'); g.input.update(0.033); expect(g.paused).toBe(true); g.input.dispose(); });
  it('a pad steps through cards only while there are cards', () => { const p = newPad(0), g = rig(); const got: string[] = []; g.input.push((_s, a, down) => { if (down) got.push(a); return false; }); const right = (): void => { p.buttons[15] = { pressed: true, value: 1 }; g.input.update(0.033); p.buttons[15] = { pressed: false, value: 0 }; g.input.update(0.033); }; right(); expect(got).toEqual(['camRight']); expect(g.input.takeCamera().yaw).toBeGreaterThan(1); got.length = 0; g.input.stepping.add(0); right(); expect(got).toEqual(['right']); expect(g.input.held(0, 'right')).toBe(false); g.input.dispose(); });
  it('the right stick points and never turns the camera, hoop or not', () => { const a = newPad(0), g = rig(); g.input.camLock.add(0); a.axes[2] = 1; g.input.update(0.033); expect([g.input.takeCamera().yaw, g.input.aim(0).x]).toEqual([0, 1]); g.input.camLock.clear(); g.input.update(0.033); expect([g.input.takeCamera().yaw, g.input.aim(0).x, g.input.hand(0).m]).toEqual([0, 1, 1]); expect(g.input.hand(0).a).toBeCloseTo(Math.PI / 2, 6); g.input.move(0, 90); expect(Math.abs(g.input.hand(0).a)).toBeCloseTo(Math.PI, 6); g.input.dispose(); });
  it('number keys are shown to those who have them', () => { const p = newPad(0), g = rig(); expect([g.input.number(0, 1), g.input.number(0, 10)]).toEqual(['1', '0']); p.buttons[0] = { pressed: true, value: 1 }; g.input.update(0.033); expect(g.input.number(0, 3)).toBe(''); g.input.dispose(); });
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

/** every action with its presses and releases, and who did it */
const told = (i: Input): string[] => { const out: string[] = []; i.push((_s, a, down, rep, by) => { if (!rep) out.push(`${down ? '+' : '-'}${a}${by.real ? '' : ' lost'}`); return false; }); return out; };
const stageOf = (): { stage: HTMLElement; input: Input; m: (t: string, buttons: number, o?: object) => void } => {
  const stage = Object.assign(new EventTarget(), { style: {}, contains: (t: unknown) => t === stage }) as unknown as HTMLElement, input = new InputManager(stage);
  const m = (t: string, buttons: number, o: object = {}): void => { const e = Object.assign(new Event(t, { cancelable: true }), { pointerId: 1, pointerType: 'mouse', clientX: 300, clientY: 200, button: 0, buttons, ctrlKey: false, ...o }); if (t === 'pointerdown' || t === 'lostpointercapture') stage.dispatchEvent(e); else { Object.defineProperty(e, 'target', { value: stage }); win.dispatchEvent(e); } };
  return { stage, input, m };
};
describe('mouse buttons are keys', () => {
  beforeEach(() => { pads.length = 0; });
  it('with the left one held the right one comes and goes in the moves: one press, one release', () => {
    const { input, m } = stageOf(), got = told(input); m('pointerdown', 1); m('pointermove', 1); m('pointermove', 3, { button: 2 }); m('pointermove', 3); m('pointermove', 1, { button: 2 }); m('pointermove', 1); input.update(0.033);
    expect(got).toEqual(['+attack', '+a', '-a']); m('pointerup', 0); input.update(0.033); expect(got.slice(3)).toEqual(['-attack']); input.dispose();
  });
  it('a press and a release within one frame both arrive, where they were made', () => { const { input, m } = stageOf(), got = told(input); m('pointerdown', 2, { button: 2, clientX: 77 }); expect(input.pointer.x).toBe(77); m('pointerup', 0, { button: 2 }); input.update(0.033); expect(got).toEqual(['+a', '-a']); input.dispose(); });
  it('what is pressed on a button of the interface is none of ours, nor its release', () => { const { input, m } = stageOf(), got = told(input), ui = {}; const e = (t: string, buttons: number): void => { const ev = Object.assign(new Event(t), { pointerId: 1, pointerType: 'mouse', clientX: 5, clientY: 5, button: 0, buttons }); Object.defineProperty(ev, 'target', { value: ui }); win.dispatchEvent(ev); }; e('pointermove', 1); m('pointermove', 1); m('pointermove', 0); input.update(0.033); expect(got).toEqual([]); m('pointerdown', 1); input.update(0.033); expect(got).toEqual(['+attack']); input.dispose(); });
  it('whoever is not asked lets go for good: blur, a page, the system. Nobody takes that for a release', () => {
    for (const how of ['blur', 'page', 'cancel', 'capture'] as const) { const { input, m } = stageOf(), got = told(input); m('pointerdown', 2, { button: 2 }); input.update(0.033); if (how === 'blur') win.dispatchEvent(new Event('blur')); else if (how === 'page') input.releaseAll(); else if (how === 'cancel') m('pointercancel', 0); else m('lostpointercapture', 2); input.update(0.033); expect(got, how).toEqual(['+a', '-a lost']); if (how !== 'cancel') { m('pointerup', 0); input.update(0.033); } expect(got.length, how).toBe(2); m('pointerdown', 2, { button: 2 }); input.update(0.033); expect(got[2], how).toBe('+a'); input.dispose(); }
  });
  it('the middle button turns the camera, the right one never does', () => { const { input, m } = stageOf(); m('pointerdown', 2, { button: 2 }); m('pointermove', 2, { clientX: 400 }); expect(input.takeCamera().yaw).toBeCloseTo(0, 6); m('pointerup', 0); m('pointerdown', 4, { button: 1, clientX: 400 }); m('pointermove', 4, { clientX: 300 }); expect(input.takeCamera().yaw).toBeCloseTo(28, 5); input.dispose(); });
  it('can be given to any action, and are printed as what they are', () => { const { input, m } = stageOf(); const got: string[] = []; input.captureKey((c) => got.push(c)); const e = Object.assign(new Event('pointerdown', { cancelable: true }), { pointerType: 'mouse', button: 3, buttons: 8 }); win.dispatchEvent(e); expect(got).toEqual(['Mouse3']); m('pointerup', 0, { button: 3 }); input.setBind('solo', 'dash', 'Mouse3'); expect([input.glyph(0, 'dash'), input.glyph(0, 'a')]).toEqual([{ kind: 'mouse', label: '4' }, { kind: 'mouse', label: 'R' }]); const said = told(input); m('pointerdown', 8, { button: 3 }); input.update(0.033); expect(said).toEqual(['+dash']); input.dispose(); });
});
describe('the pad, several things on one button', () => {
  beforeEach(() => { pads.length = 0; });
  const press = (p: ReturnType<typeof newPad>, b: number, on: boolean, value = on ? 1 : 0): void => { p.buttons[b] = { pressed: on, value }; };
  it('a trigger is down above a half and up below a third', () => { const p = newPad(0), g = rig(), got = told(g.input); for (const v of [0.3, 0.45, 0.55, 0.4, 0.36, 0.3]) { press(p, 7, v > 0.1, v); g.input.update(0.033); } expect(got).toEqual(['+attack', '-attack']); g.input.dispose(); });
  it('a stick pushed fully is the trigger as well', () => { const p = newPad(0), g = rig(), got = told(g.input); for (const v of [0.5, 0.79, 0.85, 0.7, 0.6]) { p.axes[2] = v; g.input.update(0.033); } expect(got).toEqual(['+attack', '-attack']); g.input.dispose(); });
  it('View: a tap calls the wave, half a second is the double speed', () => { const p = newPad(0), g = rig(), got = told(g.input); press(p, 8, true); g.input.update(0.1); press(p, 8, false); g.input.update(0.1); expect(got).toEqual(['+ready', '-ready']); got.length = 0; press(p, 8, true); for (let i = 0; i < 9; i++) g.input.update(0.1); press(p, 8, false); g.input.update(0.1); expect(got).toEqual(['+speed', '-speed']); g.input.dispose(); });
  it('the left stick pressed in is the automatic attack only when it is held, and not while one walks hard', () => { const p = newPad(0), g = rig(), got = told(g.input); press(p, 10, true); g.input.update(0.1); press(p, 10, false); g.input.update(0.1); expect(got).toEqual([]); p.axes[1] = -1; press(p, 10, true); for (let i = 0; i < 9; i++) g.input.update(0.1); expect(got).toEqual([]); press(p, 10, false); p.axes[1] = 0; g.input.update(0.1); press(p, 10, true); for (let i = 0; i < 9; i++) g.input.update(0.1); expect(got).toEqual(['+auto', '-auto']); g.input.dispose(); });
  it('the first that has a use for it has it: cancel before dash, sell before rank, prev before the second ability', () => { const p = newPad(0), g = rig(), got: string[] = []; let take = ''; g.input.push((_s, a, down) => { if (!down) return false; got.push(a); return a === take; }); for (const [b, first, then] of [[1, 'cancel', 'dash'], [2, 'sell', 'rank'], [4, 'prev', 'b'], [5, 'next', 'c']] as const) { got.length = 0; take = ''; pad(g.input, b); expect(got).toEqual([first, then]); got.length = 0; take = first; pad(g.input, b); expect(got).toEqual([first]); } void p; g.input.dispose(); });
});
describe('settleBinds', () => {
  it('no key twice, nothing without one, whatever stood in the save', () => {
    const keys = ['KeyQ', 'KeyE', 'KeyF', 'KeyR', 'Space', 'KeyB', 'KeyV', 'KeyH', 'Mouse0', 'Mouse2', 'Enter', 'Escape']; let seed = 7; const rnd = (n: number): number => (seed = (seed * 48271) % 2147483647) % n;
    for (let k = 0; k < 400; k++) {
      const own: Record<string, string[]> = {}; for (const a of Object.keys(DEFAULT_BINDS.solo)) if (rnd(3) === 0) own[a] = Array.from({ length: 1 + rnd(2) }, () => keys[rnd(keys.length)]); const b = settleBinds(own), seen = new Map<string, string>();
      for (const [a, list] of Object.entries(b)) { if (DEFAULT_BINDS.solo[a as 'dash'].length) expect(list.length, `${a} ${JSON.stringify(own)}`).toBeGreaterThan(0); if (a === 'confirm') continue; for (const c of list) { const w = seen.get(c); if (w) expect([w, a].sort(), c).toEqual(['cancel', 'pause']); seen.set(c, a); } }
      expect(b.confirm).toEqual(expect.arrayContaining(['Enter', ...b.interact]));
    }
  });
  it('what the player has chosen stays', () => { const b = settleBinds({ dash: ['KeyE'], interact: ['KeyQ'] }); expect([b.dash, b.interact, b.c, b.b]).toEqual([['KeyE'], ['KeyQ'], ['KeyN'], ['KeyB']].map((v, i) => (i < 2 ? v : expect.any(Array)))); expect(b.c[0]).not.toBe('KeyE'); });
});
