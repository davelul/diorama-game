/**
 * Unified input for the one player at this screen: keyboard + mouse, any gamepad and touch, whichever is used last.
 * Friends play on their own screens, so there is only slot 0; the slot number stays in the calls as "whose".
 *
 * Per frame:  input.update(dt)  →  input.move(slot, camYawDeg) / held() / pressed()  →  render.
 * Handlers pushed with `push()` see actions first (top of the stack wins) and may consume them, which is how
 * the radial menu and the draft borrow the controls without the game noticing. In menuMode presses go to `onNav` alone.
 *
 * Mouse buttons are keys like any other (Mouse0 left, Mouse1 middle, Mouse2 right, Mouse3 and Mouse4 on the side). Every release says whether the
 * player has let go (`by.real`) or something else took the key away: a lost window, a dead pad, a page. Whoever aims casts only on the first kind.
 */
import { DEG } from './math';

export type Action =
  | 'attack' | 'a' | 'b' | 'c' | 'r' | 'dash' | 'interact' | 'rank' | 'auto' | 'ready' | 'next' | 'prev' | 'cancel' | 'pause' | 'sell' | 'ping' | 'speed'
  | 'camLeft' | 'camRight' | 'zoomIn' | 'zoomOut'
  | 'up' | 'down' | 'left' | 'right' | 'confirm'
  | 'slot1' | 'slot2' | 'slot3' | 'slot4' | 'slot5' | 'slot6' | 'slot7' | 'slot8' | 'slot9' | 'slot10'
  /** gone: nothing sends it any more, `b` lies on its key. The word stays until the last reader has let go of it */ | 'q';
/** The set of keys. Older saves also hold two for sharing one keyboard; they are left alone and not read. */
export type Scheme = 'solo';
export type DeviceKind = 'kbm' | 'pad' | 'touch';
export type Binds = Record<Action, string[]>;
/** What to print on a key cap. */
export interface Glyph { kind: 'key' | 'pad' | 'mouse' | 'touch'; label: string; /** standard-mapping button index */ button?: number; brand?: PadBrand }
export type PadBrand = 'xbox' | 'ps' | 'nintendo';
export interface MoveOut { mx: number; mz: number }
/** Where a press or a release comes from. real: the player did it. false = the window lost the keyboard, a pad died, a finger was taken away by the system: whatever was being aimed is put away, never cast. code: the key, `Mouse0`…, `Pad0`…, or '' for a button on the screen */
export interface By { real: boolean; source: DeviceKind; code: string }
export type ActionHandler = (slot: number, action: Action, down: boolean, repeat: boolean, by: By) => boolean | void;

const digits = (from: string): Partial<Binds> => Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`slot${i + 1}`, [`${from}${(i + 1) % 10}`]])) as Partial<Binds>;
const none: Binds = {
  attack: [], a: [], b: [], c: [], r: [], dash: [], interact: [], rank: [], auto: [], q: [], ready: [], next: [], prev: [], cancel: [], pause: [], sell: [], ping: [], speed: [], camLeft: [], camRight: [], zoomIn: [], zoomOut: [],
  up: [], down: [], left: [], right: [], confirm: [], slot1: [], slot2: [], slot3: [], slot4: [], slot5: [], slot6: [], slot7: [], slot8: [], slot9: [], slot10: [],
};
/** No Ctrl, Alt or ⌘ here: held together with other keys they are browser shortcuts (Ctrl+W closes the page). */
const MODIFIER = /^(Control|Alt|Meta|OS)/;
export const DEFAULT_BINDS: Record<Scheme, Binds> = {
  solo: {
    ...none, ...digits('Digit'),
    up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
    attack: ['Mouse0'], a: ['Mouse2'], b: ['KeyQ'], c: ['KeyE'], r: ['KeyR'], dash: ['Space'], interact: ['KeyF', 'Enter'], rank: ['KeyB'], auto: ['KeyV'], ready: ['KeyG'], next: ['Tab'], prev: [], cancel: ['Escape'], pause: ['Escape', 'KeyP'],
    sell: ['KeyX'], ping: ['KeyT'], speed: ['KeyH'], camLeft: ['KeyZ'], camRight: ['KeyC'], zoomIn: ['Equal', 'NumpadAdd'], zoomOut: ['Minus', 'NumpadSubtract'], confirm: ['Enter', 'KeyF'],
  },
};
/** In this order keys are handed out, and in this order the settings page lists them: what one fights with first. */
export const BIND_ORDER: readonly Action[] = ['attack', 'a', 'b', 'c', 'r', 'dash', 'interact', 'rank', 'auto', 'ready', 'next', 'sell', 'ping', 'speed', 'camLeft', 'camRight', 'zoomIn', 'zoomOut', 'up', 'down', 'left', 'right', 'pause', 'prev', 'cancel',
  'slot1', 'slot2', 'slot3', 'slot4', 'slot5', 'slot6', 'slot7', 'slot8', 'slot9', 'slot10'];
/** For an action that would be left without a key. */
const SPARE = ['KeyB', 'KeyN', 'KeyM', 'KeyJ', 'KeyK', 'KeyU', 'KeyI', 'KeyO', 'KeyY'];
/** What may stand in a save: names of keys and mouse buttons, and none the browser keeps for itself. */
const usable = (c: unknown): c is string => typeof c === 'string' && /^\w{1,24}$/.test(c) && !MODIFIER.test(c);
/**
 * One key, one job: first what the player has chosen, in the order above, each key once; then the defaults where the key is still free; whoever is left with nothing gets the first spare one.
 * Two pairs share by right: confirm with interact (it follows it), cancel with pause.
 */
export function settleBinds(own: Partial<Record<Action, unknown>>): Binds {
  const out = structuredClone(none), used = new Map<string, Action>(), free = (c: string, a: Action): boolean => { const w = used.get(c); return !w || (a === 'cancel' && w === 'pause') || (a === 'pause' && w === 'cancel'); };
  const give = (a: Action, list: readonly string[]): void => { for (const c of list) if (free(c, a) && !out[a].includes(c)) { out[a].push(c); used.set(c, a); } }, std = DEFAULT_BINDS.solo;
  for (const a of BIND_ORDER) { const v = own[a]; if (Array.isArray(v)) give(a, v.filter(usable).slice(0, 4)); }
  for (const a of BIND_ORDER) if (!out[a].length) give(a, std[a]);
  for (const a of BIND_ORDER) if (!out[a].length && std[a].length) give(a, [SPARE.find((c) => !used.has(c)) ?? 'F9']);
  out.confirm = [...new Set(['Enter', ...out.interact])]; return out;
}
/**
 * Standard gamepad mapping: 0 A/✕ · 1 B/○ · 2 X/□ · 3 Y/△ · 4 LB · 5 RB · 6 LT · 7 RT · 8 View · 9 Menu · 10, 11 the sticks pressed in · 12–15 d-pad.
 * Several actions on one button: they are asked in this order, and the first that has something to do with the press takes it. 8 and 10 know how long they are held, and the d-pad turns the camera unless there is something to step through: pollPads().
 */
const PAD: readonly (readonly Action[])[] = [['interact', 'confirm'], ['cancel', 'dash'], ['sell', 'rank'], ['r'], ['prev', 'b'], ['next', 'c'], ['a'], ['attack'], [], ['pause'], [], ['ping']];
const PAD_LONG: Partial<Record<Action, number>> = { ready: 8, speed: 8, auto: 10 }, PAD_CAM: readonly Action[] = ['zoomIn', 'zoomOut', 'camLeft', 'camRight'];
/** The button that does this, -1 = none. */
export const padButton = (a: Action): number => { const b = PAD.findIndex((l) => l.includes(a)); if (b >= 0) return b; const c = PAD_CAM.indexOf(a); return c >= 0 ? 12 + c : PAD_LONG[a] ?? -1; };
/** seconds the View button is down before it is the other thing; the same for the left stick */ const LONG = 0.5, LONG3 = 0.4;
/** A trigger is down from here, and up again only from there; a stick pushed fully the same. */
const TRIGGER = [0.5, 0.35] as const, FULL = [0.8, 0.68] as const, DEAD = 0.18;
const MOUSE: readonly (readonly [bit: number, code: string])[] = [[1, 'Mouse0'], [2, 'Mouse2'], [4, 'Mouse1'], [8, 'Mouse3'], [16, 'Mouse4']];   // e.buttons
const MOUSE_LABEL: Record<string, string> = { Mouse0: 'L', Mouse1: 'M', Mouse2: 'R', Mouse3: '4', Mouse4: '5' };
const KEY_NAMES: Record<string, string> = {
  Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlRight: 'Ctrl', ControlLeft: 'Ctrl', Enter: 'Enter', NumpadEnter: 'Enter', Escape: 'Esc', Tab: 'Tab', Backspace: '⌫', Delete: 'Del',
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Comma: ',', Period: '.', Slash: '/', Minus: '−', Equal: '+',
  NumpadAdd: 'Num +', NumpadSubtract: 'Num −', NumpadDivide: 'Num /', NumpadMultiply: 'Num *', NumpadDecimal: 'Num .',
};
let layout: { get(code: string): string | undefined } | null = null;
/** Physical key code → what is printed on the user's key (AZERTY-aware where the browser tells us). */
export function keyName(code: string): string {
  const n = KEY_NAMES[code] ?? MOUSE_LABEL[code]; if (n) return n;
  const l = layout?.get(code); if (l) return l.toUpperCase();
  return code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ');
}
const PAD_LABELS: Record<PadBrand, string[]> = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', '↑', '↓', '←', '→'],
  ps: ['cross', 'circle', 'square', 'triangle', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'L3', 'R3', '↑', '↓', '←', '→'],
  nintendo: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'LS', 'RS', '↑', '↓', '←', '→'],
};
const brandOf = (id: string): PadBrand => (/054c|dualshock|dualsense|playstation|wireless controller/i.test(id) ? 'ps' : /057e|nintendo|switch|joy-con/i.test(id) ? 'nintendo' : 'xbox');

interface Slot {
  last: DeviceKind; padIndex: number;
  held: Set<Action>; pressed: Set<Action>; released: Set<Action>;
  /** whose press has been told to somebody and whose release has not, also where a handler kept it to itself and it is not `held` */ told: Set<Action>;
  /** virtual buttons (touch, UI) currently held */
  virt: Set<Action>;
  ax: number; ay: number;          // analog stick this frame (y up)
  rx: number; ry: number;          // right stick this frame (y down), without its dead zone
  goal: { x: number; z: number } | null;
}
const mkSlot = (): Slot => ({ last: 'kbm', padIndex: -1, held: new Set(), pressed: new Set(), released: new Set(), told: new Set(), virt: new Set(), ax: 0, ay: 0, rx: 0, ry: 0, goal: null });
/** `press` numbers the physical press: one key may mean several actions (Esc = cancel + pause), but it only ever does one thing */
interface Pulse { slot: number; action: Action; down: boolean; repeat: boolean; press?: number; by: By }
const SCREEN = (source: DeviceKind, real: boolean): By => ({ real, source, code: '' });
const isMac = (): boolean => typeof navigator !== 'undefined' && /Mac/.test(navigator.platform ?? '');
/** How far the mouse has to move before it takes the game over from a pad or a finger, CSS px. */
const WAKE = 4;

export class InputManager {
  slots: Slot[] = [mkSlot()];
  binds: Record<Scheme, Binds> = structuredClone(DEFAULT_BINDS);
  /** While true, gameplay and handlers get no presses (releases still arrive); `onNav` does. Set by the UI while a page is open. */
  menuMode = false;
  /** Floating touch stick, for the overlay to draw (CSS px). */
  readonly stick = { active: false, id: -1, ox: 0, oy: 0, x: 0, y: 0, r: 56 };
  /** Fraction of the screen width from the left where a touch starts the stick; held upright a little less. */
  stickZone = 0.5;
  /** Right thumb walks, left thumb attacks: the walking stick begins on the other half. The HUD puts its round ones on the other side too. */
  mirror = false;
  /**
   * The other thumb. The HUD draws its round ones and knows where they are, so it writes; whoever aims (game/aimer.ts) reads.
   * thumb: the attack stick. on = a finger is on it; x, y = how far it is pushed, -1..1 each way, y down.
   * pull: how far the finger has pulled a tile of an ability since it came down, in rem, y down. The tile itself goes down and up through virtual('a', …), and `pull` is written before the release, so that the last stretch counts.
   */
  readonly thumb = { on: false, x: 0, y: 0 }; readonly pull = { x: 0, y: 0 };
  invertCam = false; vibrate = true;
  /** Slots with a radial menu open: their right stick points at its items instead of turning the camera. */
  readonly camLock = new Set<number>();
  /** Slots choosing between cards: their left stick and d-pad step through them (left/right/up/down), as in menus. */
  readonly stepping = new Set<number>();
  /** Photo mode: a page is open, yet the stage still turns, pans, zooms and takes clicks. */
  freeCam = false;
  /** Short click or tap on the stage (not a drag). Coordinates in CSS px; ms: how long it was down. */
  onTap: ((x: number, y: number, kind: 'mouse' | 'touch', ms: number) => void) | null = null;
  /** Mouse moved over the stage. */
  onHover: ((x: number, y: number) => void) | null = null;
  /** Menu navigation: direction, confirm, back, tabs. Fired only in menuMode. */
  onNav: ((n: 'up' | 'down' | 'left' | 'right' | 'confirm' | 'back' | 'tabNext' | 'tabPrev' | 'pause', slot: number) => void) | null = null;
  /** Menu confirm was let go: ends a press-and-hold. */
  onNavUp: ((slot: number) => void) | null = null;
  onDeviceChange: ((slot: number, kind: DeviceKind) => void) | null = null;
  onPadLost: ((slot: number) => void) | null = null;
  /** seen: there has been a mouse at all */
  readonly pointer = { x: 0, y: 0, down: false, over: false, seen: false };
  /** counts what has been handed to the handlers: two of them that are told of the same press can see that it is the same */
  word = 0; /** whose press or release is being handed round just now */ now: By | null = null;

  /** keys, mouse and pad buttons that are down, and when each came down (`clock`) */
  private keys = new Map<string, number>(); private clock = 0; private yaw = 0; private way: MoveOut = { mx: 0, mz: 0 };
  /** bits of the mouse that are down, those that went down on the interface and are none of ours, and what each was taken for */ private btn = 0; private mute = 0; private readonly as = new Map<number, string>(); private grip = -1; private eat = false; private idle = { x: NaN, y: NaN };
  private queue: Pulse[] = []; private presses = 0; private spent = -1;
  private handlers: ActionHandler[] = [];
  private cam = { yaw: 0, zoom: 0, pitch: 0, px: 0, py: 0 };
  private padPrev = new Map<number, boolean[]>(); /** seconds the View button and the left stick are down, -1 = they have done their thing or it does not count */ private long = { view: 0, stick: 0 }; private full = false;
  private padNav = new Map<number, { x: number; y: number; t: number }>();
  private touches = new Map<number, { x: number; y: number; sx: number; sy: number; t: number; moved: boolean }>();
  private pinch = 0; private twist = 0; private mid = { x: 0, y: 0 };
  private drag: { id: number; x: number; y: number; sx: number; sy: number; t: number; moved: boolean; btn: number } | null = null;
  private off: (() => void)[] = [];
  private capture: ((code: string) => void) | null = null;

  constructor(readonly stage: HTMLElement) {
    const on = <K extends keyof WindowEventMap>(t: EventTarget, k: K | string, f: (e: any) => void, o?: AddEventListenerOptions): void => { t.addEventListener(k, f, o); this.off.push(() => t.removeEventListener(k, f, o)); };
    on(window, 'keydown', (e: KeyboardEvent) => this.key(e, true)); on(window, 'keyup', (e: KeyboardEvent) => this.key(e, false));
    on(window, 'blur', () => this.releaseAll());
    on(document, 'visibilitychange', () => { if (document.hidden) this.releaseAll(); });
    on(stage, 'contextmenu', (e) => e.preventDefault());
    // in play the right button fights: nowhere on the page may it open a menu. And no side button may leave the page that is bound here
    on(window, 'contextmenu', (e) => { if (!this.menuMode || this.capture || this.eat) e.preventDefault(); });
    for (const k of ['auxclick', 'mouseup', 'mousedown'] as const) on(window, k, (e: MouseEvent) => { if (this.menuMode ? this.capture || this.eat : e.button > 2 ? this.bound(`Mouse${e.button}`) : e.button === 1) e.preventDefault(); });
    on(window, 'click', (e: MouseEvent) => { if (!this.eat) return; this.eat = false; e.preventDefault(); e.stopImmediatePropagation(); }, { capture: true });
    on(window, 'pointerdown', (e: PointerEvent) => this.first(e), { capture: true });
    on(stage, 'lostpointercapture', (e: PointerEvent) => { if (e.pointerId === this.grip) { this.grip = -1; if (this.btn) this.dropMouse(); } });
    on(stage, 'pointerdown', (e: PointerEvent) => this.pdown(e)); on(window, 'pointermove', (e: PointerEvent) => this.pmove(e));
    on(window, 'pointerup', (e: PointerEvent) => this.pup(e)); on(window, 'pointercancel', (e: PointerEvent) => this.pup(e, true));
    on(stage, 'wheel', (e: WheelEvent) => { e.preventDefault(); if (this.camOk) this.cam.zoom += Math.sign(e.deltaY) * Math.min(1, Math.abs(e.deltaY) / 60) * 0.06; }, { passive: false });
    on(window, 'gamepaddisconnected', (e: GamepadEvent) => { this.padPrev.delete(e.gamepad.index); for (const k of [...this.keys.keys()]) if (k.startsWith('Pad')) this.keys.delete(k); this.slots.forEach((s, i) => { if (s.last === 'pad' && s.padIndex === e.gamepad.index) { this.letGo(s, i); this.onPadLost?.(i); } }); });
    stage.style.touchAction = 'none';
    (navigator as any).keyboard?.getLayoutMap?.().then((m: any) => { layout = m; }).catch(() => { /* not allowed in iframes */ });
    if (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches) this.slots[0].last = 'touch';
  }
  dispose(): void { this.off.forEach((f) => f()); this.off = []; }

  // ---- devices -----------------------------------------------------------------------------------------------
  /** Forget everything held; the device in use stays the device in use. */
  solo(): void { const last = this.slots[0].last; this.slots = [mkSlot()]; this.slots[0].last = last; }
  device(slot: number): DeviceKind { return this.slots[slot]?.last ?? 'kbm'; }
  /** Some hosts forbid gamepads in embedded pages: the call then throws, so ask once and remember the answer. */
  private padsOk = typeof navigator !== 'undefined' && !!navigator.getGamepads;
  pads(): Gamepad[] { if (!this.padsOk) return []; try { return navigator.getGamepads().filter((g): g is Gamepad => !!g && g.connected); } catch { this.padsOk = false; return []; } }

  // ---- reading -----------------------------------------------------------------------------------------------
  /** World-space movement for a camera yaw in degrees (0 = looking toward −Z). `pos` enables click-to-move goals. */
  move(slot: number, camYawDeg: number, pos?: { x: number; z: number }): MoveOut {
    this.yaw = camYawDeg; const out = this.walk(slot, pos); this.way = out; return out;
  }
  private walk(slot: number, pos?: { x: number; z: number }): MoveOut {
    const s = this.slots[slot]; if (!s || this.menuMode) return { mx: 0, mz: 0 };
    let x = (s.held.has('right') ? 1 : 0) - (s.held.has('left') ? 1 : 0) + s.ax, y = (s.held.has('up') ? 1 : 0) - (s.held.has('down') ? 1 : 0) + s.ay;
    if (this.stick.active) { x += this.stick.x; y -= this.stick.y; }
    const l = Math.hypot(x, y);
    if (l > 0.05) { s.goal = null; const k = l > 1 ? 1 / l : 1, a = this.yaw * DEG, c = Math.cos(a), n = Math.sin(a); x *= k; y *= k; return { mx: x * c - y * n, mz: -x * n - y * c }; }
    if (s.goal && pos) { const dx = s.goal.x - pos.x, dz = s.goal.z - pos.z, d = Math.hypot(dx, dz); if (d < 0.35) s.goal = null; else { const k = Math.min(1, d / 0.9) / d; return { mx: dx * k, mz: dz * k }; } }
    return { mx: 0, mz: 0 };
  }
  /** Click-to-move: walk in a straight line until there, or until the player steers. */
  moveTo(slot: number, goal: { x: number; z: number } | null): void { const s = this.slots[slot]; if (s) s.goal = goal; }
  /** The way one walked when move() was last asked; null = one stands. */
  get heading(): number | null { const { mx, mz } = this.way; return Math.hypot(mx, mz) > 0.1 ? Math.atan2(mx, mz) : null; }
  /** A direction on the screen (y down) in the world, for the camera move() was last asked with. */
  turned(x: number, y: number): number { const a = this.yaw * DEG, c = Math.cos(a), n = Math.sin(a); return Math.atan2(x * c + y * n, -x * n + y * c); }
  /** Where the right stick or the other thumb points, in the world, and how far it is pushed: m 0..1, 0 = it does not point. */
  hand(slot: number): { m: number; a: number } { const s = this.slots[slot], t = this.thumb, x = s?.last === 'touch' ? t.x : s?.rx ?? 0, y = s?.last === 'touch' ? t.y : s?.ry ?? 0, m = Math.hypot(x, y); return { m: m > 0 ? Math.min(1, m) : 0, a: m > 0 ? this.turned(x, y) : 0 }; }
  /** Seconds since a key or button of this action has gone down, whoever had a use for it; -1 = none is down. */
  downFor(a: Action): number { let t = -1; const b = padButton(a); for (const c of this.binds.solo[a]) { const w = this.keys.get(c); if (w !== undefined) t = Math.max(t, this.clock - w); } const w = b >= 0 ? this.keys.get(`Pad${b}`) : undefined; return w === undefined ? t : Math.max(t, this.clock - w); }
  private bound(code: string): boolean { const b = this.binds.solo; for (const k in b) if (b[k as Action].includes(code)) return true; return false; }
  /** Right stick of the slot's pad, screen space, magnitude 0..1 (y down). */
  aim(slot: number): { x: number; y: number } { const s = this.slots[slot]; return { x: s?.rx ?? 0, y: s?.ry ?? 0 }; }
  held(slot: number, a: Action): boolean { return !this.menuMode && !!this.slots[slot]?.held.has(a); }
  /** True for exactly one frame per press, even for presses shorter than a frame. */
  pressed(slot: number, a: Action): boolean { return !this.menuMode && !!this.slots[slot]?.pressed.has(a); }
  released(slot: number, a: Action): boolean { return !!this.slots[slot]?.released.has(a); }
  /** Camera wishes since the last call: degrees of yaw, and a zoom factor to multiply with. Pitch (degrees) and pan (CSS px) only come in `freeCam`. */
  takeCamera(): { yaw: number; zoom: number; pitch: number; px: number; py: number } { const c = { ...this.cam, yaw: this.cam.yaw * (this.invertCam ? -1 : 1), zoom: Math.exp(this.cam.zoom) }; this.cam = { yaw: 0, zoom: 0, pitch: 0, px: 0, py: 0 }; return c; }
  private get camOk(): boolean { return !this.menuMode || this.freeCam; }
  /** Virtual button from the touch overlay or a HUD click. real = false: the finger was taken away (pointercancel, the tile has gone), not lifted. */
  virtual(slot: number, a: Action, down: boolean, real = true): void { const s = this.slots[slot]; if (!s) return; if (down === s.virt.has(a)) return; if (down) s.virt.add(a); else s.virt.delete(a); this.queue.push({ slot, action: a, down, repeat: false, by: SCREEN(s.last, real) }); }
  /** A short buzz of the phone, where there is one. */
  buzz(ms: number): void { if (this.vibrate) try { navigator.vibrate?.(ms); } catch { /* not allowed here */ } }
  tap(slot: number, a: Action): void { this.virtual(slot, a, true); this.virtual(slot, a, false); }
  push(f: ActionHandler): () => void { this.handlers.push(f); return () => { const i = this.handlers.lastIndexOf(f); if (i >= 0) this.handlers.splice(i, 1); }; }
  rumble(slot: number, strong: number, ms: number): void {
    const s = this.slots[slot]; if (!this.vibrate || !s || s.last !== 'pad') return;
    const g = this.pads().find((p) => p.index === s.padIndex) as any; g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong * 0.6 })?.catch?.(() => { /* unsupported */ });
  }
  /** The key that picks number `n` (1–10) from a list, or '' on a pad or a touch screen. */
  number(slot: number, n: number): string { return this.device(slot) === 'kbm' ? this.glyph(slot, `slot${n}` as Action).label : ''; }
  glyph(slot: number, a: Action): Glyph {
    const s = this.slots[slot]; const kind = s?.last ?? 'kbm';
    if (kind === 'touch') return { kind: 'touch', label: '' };
    if (kind === 'pad') { const b = padButton(a); const g = this.pads().find((p) => p.index === s!.padIndex); const brand = g ? brandOf(g.id) : 'xbox'; if (b >= 0) return { kind: 'pad', button: b, brand, label: PAD_LABELS[brand][b] }; }
    return this.keyGlyph(this.binds.solo[a]?.[0]);
  }
  /** What a pad has for it, whatever is in the hand: for lists. null = no button. */
  padGlyph(a: Action): Glyph | null { const b = padButton(a), g = this.pads()[0], brand = g ? brandOf(g.id) : 'xbox'; return b < 0 ? null : { kind: 'pad', button: b, brand, label: PAD_LABELS[brand][b] }; }
  /** A key or a mouse button, whatever is in the hand just now. */
  keyGlyph(code: string | undefined): Glyph { const m = code && MOUSE_LABEL[code]; return m ? { kind: 'mouse', label: m } : { kind: 'key', label: code ? keyName(code) : '' }; }
  /** Rebinding: the next key or mouse button pressed is handed to `cb` instead of the game. Escape cancels with '', and so does a click on something marked `data-uncap`. */
  captureKey(cb: (code: string) => void): () => void { this.capture = cb; return () => { if (this.capture === cb) this.capture = null; }; }
  /** One key, one job. Whoever loses its last key to `a` gets the one `a` had. */
  setBind(scheme: Scheme, a: Action, code: string): void {
    if (!code) return; const b = this.binds[scheme], had = b[a][0];
    for (const k in b) if (k !== 'confirm' && k !== a && b[k as Action].includes(code)) { const left = b[k as Action].filter((c) => c !== code); b[k as Action] = left.length || !had || had === code ? left : [had]; }
    b[a] = [code, ...b[a].filter((c) => c !== code).slice(1)]; this.tieConfirm();
  }
  /** Menus and drafts take the interact key, and Enter whatever it is bound to: they can always be answered. */
  private tieConfirm(): void { const { solo } = this.binds; solo.confirm = [...new Set(['Enter', ...solo.interact])]; }
  /** Binds from a save: whatever does not make sense, or would leave an action without a key, falls back to the default. */
  loadBinds(saved: unknown): void {
    this.resetBinds(); if (!saved || typeof saved !== 'object') return;
    const from = (saved as Record<string, unknown>).solo; if (from && typeof from === 'object') this.binds.solo = settleBinds(from as Partial<Record<Action, unknown>>);
  }
  resetBinds(): void { this.binds = structuredClone(DEFAULT_BINDS); }

  // ---- frame ------------------------------------------------------------------------------------------------
  update(dt: number): void {
    this.clock += dt; for (const s of this.slots) if (s) { s.pressed.clear(); s.released.clear(); s.ax = s.ay = s.rx = s.ry = 0; }
    this.pollPads(dt);
    const q = this.queue; this.queue = [];
    for (const p of q) this.dispatch(p);
    if (!this.menuMode) for (const s of this.slots) if (s) { const v = s.last === 'pad' ? 110 : 90; if (s.held.has('camLeft')) this.cam.yaw -= v * dt; if (s.held.has('camRight')) this.cam.yaw += v * dt; if (s.held.has('zoomIn')) this.cam.zoom -= 0.9 * dt; if (s.held.has('zoomOut')) this.cam.zoom += 0.9 * dt; }
  }
  releaseAll(): void {
    for (const k of [...this.keys.keys()]) if (!k.startsWith('Pad')) this.keys.delete(k); this.stick.active = false; this.stick.id = -1; this.stick.x = this.stick.y = 0; this.drag = null; this.touches.clear(); this.full = false; this.mute |= this.btn; this.thumb.on = false; this.thumb.x = this.thumb.y = this.pull.x = this.pull.y = 0;
    this.slots.forEach((s, slot) => { if (s) this.letGo(s, slot); });
  }
  private letGo(s: Slot, slot: number): void { s.virt.clear(); for (const a of new Set([...s.held, ...s.told])) this.queue.push({ slot, action: a, down: false, repeat: false, by: SCREEN(s.last, false) }); }

  private dispatch(p: Pulse): void {
    const s = this.slots[p.slot]; if (!s) return; this.word++; this.now = p.by;
    if (!p.down) { s.held.delete(p.action); s.told.delete(p.action); s.released.add(p.action); }
    // the first action of a press that has an effect uses the press up: Esc closes the sign and does not hang it up again
    if (p.down && p.press !== undefined && p.press === this.spent) return; const was = this.menuMode; if (p.down && !was) s.told.add(p.action); const spend = (): void => { if (p.down && p.press !== undefined) this.spent = p.press; };
    if (!was || !p.down) for (let i = this.handlers.length - 1; i >= 0; i--) if (this.handlers[i](p.slot, p.action, p.down, p.repeat, p.by)) { spend(); return; }
    if (this.menuMode !== was) { spend(); return; }
    if (!p.down) { if (this.menuMode && p.action === 'confirm') this.onNavUp?.(p.slot); return; }
    if (this.menuMode) {
      if (!this.onNav) return;
      const a = p.action;
      if (a === 'up' || a === 'down' || a === 'left' || a === 'right') this.onNav(a, p.slot);
      else if (!p.repeat) { if (a === 'confirm' || a === 'cancel' || a === 'next' || a === 'prev' || a === 'pause') spend(); if (a === 'confirm') this.onNav('confirm', p.slot); else if (a === 'cancel') this.onNav('back', p.slot); else if (a === 'next') this.onNav('tabNext', p.slot); else if (a === 'prev') this.onNav('tabPrev', p.slot); else if (a === 'pause') this.onNav('pause', p.slot); }
      return;
    }
    if (!p.repeat) { s.held.add(p.action); s.pressed.add(p.action); } else s.held.add(p.action);
  }
  private setLast(slot: number, k: DeviceKind): void { const s = this.slots[slot]; if (s && s.last !== k) { s.last = k; this.onDeviceChange?.(slot, k); } }

  private key(e: KeyboardEvent, down: boolean): void {
    const t = e.target as HTMLElement | null; const typing = !!t && (t.tagName === 'INPUT' && !/range|checkbox|radio/.test((t as HTMLInputElement).type) || t.tagName === 'TEXTAREA' || t.isContentEditable);
    const out = this.menuMode && e.code === 'Escape' && t?.tagName === 'INPUT' && !e.isComposing;   // the way back works from inside a line of text too
    if (down && ((typing && !out) || e.ctrlKey || e.metaKey || e.altKey)) return;   // letting go always counts, or the hero walks on by himself
    if (this.capture && down) { e.preventDefault(); const c = this.capture; this.capture = null; c(e.code === 'Escape' ? '' : e.code); return; }
    const used = this.code(e.code, down, e.repeat, e.shiftKey);
    // keep browser shortcuts and native button activation out of the way of the game, but let real focus work in menus
    if (used && (!this.menuMode || /^Arrow|^Tab$|^Space$|^Enter$/.test(e.code))) { if (!(this.menuMode && e.code === 'Space')) e.preventDefault(); }
  }
  /** A key or a mouse button goes down or comes up: one press, however many actions lie on it. */
  private code(code: string, down: boolean, repeat = false, shift = false): boolean {
    let used = false; const press = ++this.presses, b = this.binds.solo, by: By = { real: true, source: 'kbm', code };
    for (const k in b) {
      const a = k as Action; if (!b[a].includes(code)) continue; used = true;
      const act: Action = a === 'next' && shift && code === 'Tab' ? 'prev' : a;
      if (down) { this.setLast(0, 'kbm'); this.queue.push({ slot: 0, action: act, down: true, repeat, press, by }); }
      else if (!b[a].some((c) => c !== code && this.keys.has(c))) this.queue.push({ slot: 0, action: act, down: false, repeat: false, by });
    }
    if (!used && code === 'Mouse2' && down && !this.menuMode) this.queue.push({ slot: 0, action: 'cancel', down: true, repeat: false, press, by });   // nothing lies on it: then it puts away, as it does everywhere
    if (!down) this.keys.delete(code); else if (!this.keys.has(code)) this.keys.set(code, this.clock); return used;
  }
  /** What is down on the mouse now, against what was: with one button held, another one gives no pointerdown, only a pointermove with other `buttons`. */
  private buttons(e: PointerEvent, ours: boolean): void {
    const now = e.buttons ?? 0, d = now ^ this.btn; this.btn = now; if (!d) return;
    for (const [bit, name] of MOUSE) if (d & bit) {
      if (now & bit) { if (!ours) { this.mute |= bit; continue; } this.mute &= ~bit; const code = bit === 1 && e.ctrlKey && isMac() ? 'Mouse2' : name; this.as.set(bit, code); this.code(code, true); }   // pressed on a button of the interface: not ours
      else { if (this.mute & bit) this.mute &= ~bit; else this.code(this.as.get(bit) ?? name, false); this.as.delete(bit); }
    }
  }
  /** The system has taken the mouse away from us. */
  private dropMouse(): void { const s = this.slots[0]; for (const c of this.as.values()) { this.keys.delete(c); for (const a of BIND_ORDER) if (this.binds.solo[a].includes(c) && s.told.has(a)) this.queue.push({ slot: 0, action: a, down: false, repeat: false, by: { real: false, source: 'kbm', code: c } }); } this.mute |= this.btn; this.as.clear(); }
  /** Any press of a pointer, before anybody else sees it: which device is in the hand, and a mouse button for whoever waits for one. */
  private first(e: PointerEvent): void {
    if (e.pointerType === 'touch') { this.setLast(0, 'touch'); return; } this.setLast(0, 'kbm'); const c = this.capture; if (!c) return;
    const t = e.target as Element | null; this.capture = null; if (t?.closest?.('[data-uncap]')) { c(''); return; } this.eat = true; e.preventDefault(); e.stopImmediatePropagation(); this.btn = e.buttons ?? 0; this.mute |= this.btn; c(`Mouse${e.button}`);
  }
  private pollPads(dt: number): void {
    for (const g of this.pads()) {
      const prev = this.padPrev.get(g.index) ?? [], now = g.buttons.map((b, i) => (i === 6 || i === 7 ? Math.max(b.value, b.pressed && !b.value ? 1 : 0) > TRIGGER[prev[i] ? 1 : 0] : b.pressed || b.value > 0.5)); this.padPrev.set(g.index, now);
      const slot = 0, s = this.slots[slot], st = (x: number, y: number): [number, number, number] => { const l = Math.hypot(x, y); if (l < DEAD) return [0, 0, l]; const k = Math.min(1, (l - DEAD) / (0.92 - DEAD)) / l; return [x * k, y * k, l]; };
      const [lx, ly, ll] = st(g.axes[0] ?? 0, g.axes[1] ?? 0), [rx, ry, rl] = st(g.axes[2] ?? 0, g.axes[3] ?? 0), free = !this.menuMode && !this.stepping.has(slot) && !this.camLock.has(slot);
      if (lx || ly || rx || ry || now.some(Boolean)) { s.padIndex = g.index; this.setLast(slot, 'pad'); this.idle.x = NaN; }
      s.ax += lx; s.ay -= ly; if (rx || ry) { s.rx = rx; s.ry = ry; }
      const base = (this.presses += 20) - 20, push = (action: Action, down: boolean, b: number, real = true): void => { this.queue.push({ slot, action, down, repeat: false, ...(down ? { press: base + b } : {}), by: { real, source: 'pad', code: `Pad${b}` } }); };   // one press number per button
      const tap = (a: Action, b: number): void => { push(a, true, b); push(a, false, b); };
      // the right stick pushed fully is the trigger as well, unless it points at something
      const full = free && rl > FULL[this.full ? 1 : 0], mine = s.padIndex === g.index; if (mine) { this.full = full; now[7] ||= full; }   // `now` is what the next frame compares with
      for (let b = 0; b < Math.min(12, now.length); b++) if (now[b] !== !!prev[b]) { if (now[b]) this.keys.set(`Pad${b}`, this.clock); else this.keys.delete(`Pad${b}`); for (const a of PAD[b]) push(a, now[b], b); }
      // View: a tap calls the wave, held it is the double speed. The left stick pressed in: only held, and only standing still, for one leans on it when walking hard
      const L = this.long; if (!now[8]) { if (prev[8] && L.view >= 0) tap('ready', 8); L.view = 0; } else if (L.view >= 0 && (L.view += dt) >= LONG) { L.view = -1; tap('speed', 8); }
      if (!now[10]) L.stick = 0; else if (L.stick >= 0) { L.stick += dt; if (ll > 0.5) L.stick = -1; else if (L.stick >= LONG3) { L.stick = -1; tap('auto', 10); } }
      for (let b = 12; b < 16; b++) { const a = PAD_CAM[b - 12], on = now[b] && free; if (on !== s.held.has(a) && (on || prev[b])) push(a, on, b); }
      if (!free) {
        // d-pad and stick as repeating navigation; round a site only the d-pad, one may walk away
        const n = this.padNav.get(g.index) ?? { x: 0, y: 0, t: 0 }; let x = (now[15] ? 1 : 0) - (now[14] ? 1 : 0), y = (now[13] ? 1 : 0) - (now[12] ? 1 : 0);
        if (!x && !y && !this.camLock.has(slot)) { if (Math.abs(lx) > 0.55 && Math.abs(lx) > Math.abs(ly)) x = Math.sign(lx); else if (Math.abs(ly) > 0.55) y = Math.sign(ly); }
        if (x !== n.x || y !== n.y) { n.x = x; n.y = y; n.t = 0.38; if (x || y) this.nav(slot, x, y, false); } else if (x || y) { n.t -= dt; if (n.t <= 0) { n.t = 0.11; this.nav(slot, x, y, true); } }
        this.padNav.set(g.index, n);
      }
    }
  }
  private nav(slot: number, x: number, y: number, repeat: boolean): void { const action: Action = x > 0 ? 'right' : x < 0 ? 'left' : y > 0 ? 'down' : 'up', by: By = { real: true, source: 'pad', code: '' }; this.queue.push({ slot, action, down: true, repeat, by }); this.queue.push({ slot, action, down: false, repeat: false, by }); }

  // ---- pointer ----------------------------------------------------------------------------------------------
  private pdown(e: PointerEvent): void {
    this.pointer.x = e.clientX; this.pointer.y = e.clientY;
    if (e.pointerType === 'touch') {
      this.setLast(0, 'touch');
      const upright = typeof innerHeight !== 'undefined' && innerHeight > innerWidth, zone = upright ? Math.min(0.45, this.stickZone) : this.stickZone, inZone = this.mirror ? e.clientX > innerWidth * (1 - zone) : e.clientX < innerWidth * zone;
      if (!this.menuMode && !this.stick.active && inZone) { Object.assign(this.stick, { active: true, id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }); }
      this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false });
      this.pinch = 0;
    } else {
      this.setLast(0, 'kbm'); this.pointer.down = e.button === 0; this.pointer.seen = true; this.pointer.over = true;
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, btn: e.button, t: performance.now(), moved: false };
      try { this.stage.setPointerCapture?.(e.pointerId); this.grip = e.pointerId; } catch { this.grip = -1; }   // an attack that is dragged over the interface goes on
      this.buttons(e, true);   // after the place: a press aims where it was made
    }
    (document.activeElement as HTMLElement | null)?.blur?.();
  }
  private pmove(e: PointerEvent): void {
    if (e.pointerType === 'touch') {
      const t = this.touches.get(e.pointerId); if (!t) return; const px = t.x, py = t.y; t.x = e.clientX; t.y = e.clientY; if (Math.hypot(t.x - t.sx, t.y - t.sy) > 12) t.moved = true;
      const st = this.stick;
      if (st.active && st.id === e.pointerId) {
        let dx = t.x - st.ox, dy = t.y - st.oy; const l = Math.hypot(dx, dy);
        if (l > st.r) { const k = (l - st.r) / l; st.ox += dx * k; st.oy += dy * k; dx = t.x - st.ox; dy = t.y - st.oy; }   // the base follows the thumb
        const m = Math.hypot(dx, dy) / st.r, dead = 0.14; const g = m < dead ? 0 : (m - dead) / (1 - dead) / (m || 1); st.x = (dx / st.r) * g; st.y = (dy / st.r) * g;
      }
      const free = [...this.touches.entries()].filter(([id]) => !(st.active && st.id === id)).map(([, v]) => v);
      if (free.length === 1 && t.moved && !(st.active && st.id === e.pointerId) && this.camOk) { this.cam.yaw -= (t.x - px) * 0.25; if (this.freeCam) this.cam.pitch += (t.y - py) * 0.2; }
      else if (free.length === 2 && this.camOk) {
        const [a, b] = free; const d = Math.hypot(a.x - b.x, a.y - b.y), w = Math.atan2(b.y - a.y, b.x - a.x);
        if (this.pinch) { this.cam.zoom -= Math.log(d / this.pinch); let r = w - this.twist; if (r > Math.PI) r -= 2 * Math.PI; if (r < -Math.PI) r += 2 * Math.PI; this.cam.yaw -= r / DEG; if (this.freeCam) { this.cam.px += (a.x + b.x) / 2 - this.mid.x; this.cam.py += (a.y + b.y) / 2 - this.mid.y; } }
        this.pinch = d; this.twist = w; this.mid.x = (a.x + b.x) / 2; this.mid.y = (a.y + b.y) / 2;
      }
      return;
    }
    const P = this.pointer, px = P.x, py = P.y; P.x = e.clientX; P.y = e.clientY; P.seen = true; P.over = e.target === this.stage || !!this.stage.contains?.(e.target as Node);
    if (this.slots[0].last !== 'kbm') { const i = this.idle; if (Number.isNaN(i.x)) { i.x = P.x; i.y = P.y; } else if (Math.hypot(P.x - i.x, P.y - i.y) >= WAKE) this.setLast(0, 'kbm'); }
    if (P.over) this.onHover?.(e.clientX, e.clientY); this.buttons(e, this.grip >= 0 || P.over);
    if (this.btn & 4 && !(this.mute & 4) && !this.menuMode && !this.bound('Mouse1')) this.cam.yaw -= (P.x - px) * 0.28;
    const d = this.drag; if (!d || d.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 5) d.moved = true;
    if (d.moved && this.freeCam) { if (d.btn === 0) { this.cam.yaw -= (e.clientX - d.x) * 0.28; this.cam.pitch += (e.clientY - d.y) * 0.2; } else { this.cam.px += e.clientX - d.x; this.cam.py += e.clientY - d.y; } }
    d.x = e.clientX; d.y = e.clientY;
  }
  private pup(e: PointerEvent, cancelled = false): void {
    if (e.pointerType === 'touch') {
      const t = this.touches.get(e.pointerId); this.touches.delete(e.pointerId); this.pinch = 0;
      if (this.stick.id === e.pointerId) { this.stick.active = false; this.stick.id = -1; this.stick.x = this.stick.y = 0; }
      if (t && !t.moved && !cancelled && performance.now() - t.t < 350 && this.camOk) this.onTap?.(e.clientX, e.clientY, 'touch', performance.now() - t.t);
      return;
    }
    if (this.eat) setTimeout(() => { this.eat = false; }, 60);   // the click or the menu that belongs to it comes right behind
    if (cancelled) { this.dropMouse(); this.btn = this.mute = 0; } else { this.pointer.x = e.clientX; this.pointer.y = e.clientY; this.buttons(e, false); } if (!this.btn) this.grip = -1;
    this.pointer.down = false; const d = this.drag; this.drag = null;
    if (d && !d.moved && !cancelled && d.btn === 0 && performance.now() - d.t < 400 && this.camOk) this.onTap?.(e.clientX, e.clientY, 'mouse', performance.now() - d.t);
  }
}
