/** Old choices in a new release: every key has one job, nobody loses one they chose, and what is out of range is put right (docs/round4/controls.md, 15.2). */
import { describe, expect, it } from 'vitest';
import { BIND_ORDER, DEFAULT_BINDS, InputManager, settleBinds, type Action, type Binds } from '@/core/input';
import { BINDS_V, mendSettings } from '@/ui/settings-save';
import { defaultSettings, migrate, type Settings } from '@/ui/store';

/** the keys of round three, as every save of it holds them */
const OLD = (): Record<string, string[]> => ({
  up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], interact: ['KeyE', 'Enter'], dash: ['Space', 'ShiftLeft'], q: ['KeyQ'], r: ['KeyR'], ready: ['KeyG'], next: ['Tab'], prev: [], cancel: ['Escape'], pause: ['Escape', 'KeyP'],
  sell: ['KeyX'], ping: ['KeyT'], speed: ['KeyF'], camLeft: ['KeyZ'], camRight: ['KeyC'], zoomIn: ['Equal', 'NumpadAdd'], zoomOut: ['Minus', 'NumpadSubtract'], confirm: ['Enter', 'KeyE'],
  ...Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`slot${i + 1}`, [`Digit${(i + 1) % 10}`]])),
});
const save = (solo: Record<string, unknown> | null, more: Record<string, unknown> = {}): unknown => ({ v: 1, settings: { ...defaultSettings(), bindsV: undefined, clickMove: true, binds: solo ? { solo } : {}, ...more } });
const keys = (s: Settings): Binds => s.binds.solo ?? DEFAULT_BINDS.solo;
/** every key has one job (Esc has two by right, and confirm follows interact), and nobody is left without one */
function sound(b: Binds): void {
  const who = new Map<string, Action>(); for (const a of BIND_ORDER) { if (DEFAULT_BINDS.solo[a].length) expect(b[a].length, a).toBeGreaterThan(0); for (const c of b[a]) { const o = who.get(c); if (o && !((a === 'cancel' && o === 'pause') || (a === 'pause' && o === 'cancel'))) throw new Error(`${c} does ${o} and ${a}`); who.set(c, a); } }
  expect(b.confirm).toEqual([...new Set(['Enter', ...b.interact])]); expect(b.q).toEqual([]);
}

describe('keys of an older release', () => {
  it('whoever never touched them gets the new ones', () => {
    const s = migrate(save(OLD())).settings; expect(s.bindsV).toBe(BINDS_V); expect(keys(s)).toEqual(DEFAULT_BINDS.solo); sound(keys(s));
  });
  it('no keys in the save: nothing is invented', () => { const s = migrate(save(null)).settings; expect(s.binds).toEqual({}); expect(s.bindsV).toBe(BINDS_V); });
  it('a key one has chosen oneself stays, also where the new ones want it', () => {
    const b = keys(migrate(save({ ...OLD(), q: ['KeyF'], speed: ['KeyQ'] })).settings); expect(b.b).toEqual(['KeyF']); expect(b.speed).toEqual(['KeyQ']); expect(b.interact).not.toContain('KeyF'); expect(b.interact).toContain('Enter'); sound(b);
  });
  it('q has become b', () => { const b = keys(migrate(save({ ...OLD(), q: ['KeyU'] })).settings); expect(b.b).toEqual(['KeyU']); sound(b); });
  it('the left button given to something else stays there, and the attack gets a key of its own', () => { const b = keys(migrate(save({ ...OLD(), dash: ['Mouse0'] })).settings); expect(b.dash).toContain('Mouse0'); expect(b.attack).not.toContain('Mouse0'); sound(b); });
  it('E, F and Q in every combination: no key twice, nobody without', () => {
    const codes = ['KeyE', 'KeyF', 'KeyQ', 'KeyB', 'KeyV', 'KeyH', 'Mouse0', 'Mouse2', 'Space'], what = ['interact', 'dash', 'q', 'speed', 'r'];
    for (const a of what) for (const c of codes) for (const a2 of what) for (const c2 of codes) { const o = OLD(); o[a] = [c]; o[a2] = [c2]; const b = keys(migrate(save(o)).settings); sound(b); }
  });
  it('a save of today is left alone: who chose the old keys anew keeps them', () => {
    const solo = settleBinds({ ...DEFAULT_BINDS.solo, c: ['KeyO'], interact: ['KeyE', 'Enter'] }), s = migrate(save(solo as unknown as Record<string, unknown>, { bindsV: BINDS_V })).settings; expect(keys(s).interact).toEqual(['KeyE', 'Enter']); expect(keys(s).c).toEqual(['KeyO']);
  });
  it('twice is the same as once', () => { const a = migrate(save({ ...OLD(), q: ['KeyF'] })), b = migrate(JSON.parse(JSON.stringify(a))); expect(b.settings).toEqual(a.settings); });
  it('rubbish in the save is no keys', () => { for (const x of [5, 'KeyE', { interact: 7, dash: [null, 'Space'], q: [{}] }, []]) { const s = migrate({ v: 1, settings: { binds: { solo: x } } }).settings, b = s.binds.solo; if (b && typeof b === 'object' && !Array.isArray(b) && Object.keys(b).length) sound(b); } });
  it('the input takes what comes out of it', () => { const s = migrate(save({ ...OLD(), q: ['KeyU'] })).settings, i = Object.create(InputManager.prototype) as InputManager; i.loadBinds(s.binds); sound(i.binds.solo); expect(i.binds.solo.b).toEqual(['KeyU']); });
});

describe('the other choices', () => {
  it('walking by clicking was on for everybody: it is gone, and the new one is off', () => { const s = migrate(save(null)).settings; expect('clickMove' in s).toBe(false); expect(s.clickWalk).toBe(false); });
  it('new ones have what they come with', () => { const s = migrate({ v: 1, settings: {} }).settings; expect(s.autoAttack).toEqual({ kbm: false, pad: false, touch: true }); expect(s.castMode).toBe('show'); expect(s.assist).toBe('light'); expect(s.camLean && s.hitPause && s.words).toBe(true); expect(s.touchSwap || s.autoPoints).toBe(false); });
  it('values nobody knows fall back, field by field', () => {
    const s = migrate({ v: 1, settings: { castMode: 'later', assist: 9, autoAttack: { kbm: true, pad: 'yes' } } }).settings; expect(s.castMode).toBe('show'); expect(s.assist).toBe('light'); expect(s.autoAttack).toEqual({ kbm: true, pad: false, touch: true });
    expect(mendSettings({ ...defaultSettings(), autoAttack: null as never }, 0).autoAttack).toEqual({ kbm: false, pad: false, touch: true });
  });
});
