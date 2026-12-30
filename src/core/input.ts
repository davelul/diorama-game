/**
 * Unified input for up to four local players: keyboard + mouse, two halves of one keyboard, gamepads and touch.
 *
 * Per frame:  input.update(dt)  →  input.move(slot, camYawDeg) / held() / pressed()  →  render.
 * Handlers pushed with `push()` see actions first (top of the stack wins) and may consume them, which is how
 * the radial menu and the draft borrow the controls without the game noticing. In menuMode presses go to `onNav` alone.
 */
import { DEG } from './math';

export type Action =
  | 'interact' | 'dash' | 'q' | 'r' | 'ready' | 'next' | 'prev' | 'cancel' | 'pause' | 'sell' | 'ping' | 'speed'
  | 'camLeft' | 'camRight' | 'zoomIn' | 'zoomOut'
  | 'up' | 'down' | 'left' | 'right' | 'confirm'
  | 'slot1' | 'slot2' | 'slot3' | 'slot4' | 'slot5' | 'slot6' | 'slot7' | 'slot8' | 'slot9' | 'slot10';
export type Scheme = 'solo' | 'left' | 'right';
export type Device =
  | { kind: 'auto' }                      // solo: any keyboard, any pad, mouse and touch drive slot 0
  | { kind: 'kb'; scheme: 'left' | 'right' }
  | { kind: 'pad'; index: number };
export type DeviceKind = 'kbm' | 'pad' | 'touch';
export type Binds = Record<Action, string[]>;
/** What to print on a key cap. */
export interface Glyph { kind: 'key' | 'pad' | 'mouse' | 'touch'; label: string; /** standard-mapping button index */ button?: number; brand?: PadBrand }
export type PadBrand = 'xbox' | 'ps' | 'nintendo';
export interface MoveOut { mx: number; mz: number }
export type ActionHandler = (slot: number, action: Action, down: boolean, repeat: boolean) => boolean | void;

const digits = (from: string): Partial<Binds> => Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`slot${i + 1}`, [`${from}${(i + 1) % 10}`]])) as Partial<Binds>;
const none: Binds = {
  interact: [], dash: [], q: [], r: [], ready: [], next: [], prev: [], cancel: [], pause: [], sell: [], ping: [], speed: [], camLeft: [], camRight: [], zoomIn: [], zoomOut: [],
  up: [], down: [], left: [], right: [], confirm: [], slot1: [], slot2: [], slot3: [], slot4: [], slot5: [], slot6: [], slot7: [], slot8: [], slot9: [], slot10: [],
};
/** No Ctrl, Alt or ⌘ here: held together with the other player's keys they are browser shortcuts (Ctrl+W closes the page). */
const MODIFIER = /^(Control|Alt|Meta|OS)/;
export const DEFAULT_BINDS: Record<Scheme, Binds> = {
  solo: {
    ...none, ...digits('Digit'),
    up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
    interact: ['KeyE', 'Enter'], dash: ['Space', 'ShiftLeft'], q: ['KeyQ'], r: ['KeyR'], ready: ['KeyG'], next: ['Tab'], prev: [], cancel: ['Escape'], pause: ['Escape', 'KeyP'],
    sell: ['KeyX'], ping: ['KeyT'], speed: ['KeyF'], camLeft: ['KeyZ'], camRight: ['KeyC'], zoomIn: ['Equal', 'NumpadAdd'], zoomOut: ['Minus', 'NumpadSubtract'], confirm: ['Enter', 'KeyE'],
  },
  left: {
    ...none, ...digits('Digit'),
    up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'],
    interact: ['KeyE'], dash: ['Space', 'ShiftLeft'], q: ['KeyQ'], r: ['KeyR'], ready: ['KeyG'], next: ['Tab'], cancel: ['Escape'], pause: ['Escape'],
    sell: ['KeyX'], ping: ['KeyT'], speed: ['KeyF'], camLeft: ['KeyZ'], camRight: ['KeyC'], confirm: ['KeyE'],
  },
  right: {
    ...none, ...digits('Numpad'),
    up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'],
    interact: ['Enter', 'NumpadEnter'], dash: ['ShiftRight'], q: ['Comma', 'NumpadDivide'], r: ['Period', 'NumpadMultiply'], ready: ['Backspace', 'NumpadAdd'],
    next: ['Slash', 'NumpadDecimal'], cancel: ['Escape'], pause: ['Escape'], sell: ['Delete', 'NumpadSubtract'], ping: ['KeyM'], confirm: ['Enter', 'NumpadEnter'],
  },
};
/** Standard gamepad mapping: 0 A/✕ · 1 B/○ · 2 X/□ · 3 Y/△ · 4 LB · 5 RB · 6 LT · 7 RT · 8 Back · 9 Start · 12–15 d-pad. */
const PAD: Partial<Record<Action, number[]>> = {
  interact: [0], cancel: [1], dash: [1, 7], q: [2], r: [3], ready: [12], next: [5], prev: [4], pause: [9], sell: [14], ping: [6], speed: [13], confirm: [0],
};
const KEY_NAMES: Record<string, string> = {
  Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlRight: 'Ctrl', ControlLeft: 'Ctrl', Enter: 'Enter', NumpadEnter: 'Enter', Escape: 'Esc', Tab: 'Tab', Backspace: '⌫', Delete: 'Del',
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Comma: ',', Period: '.', Slash: '/', Minus: '−', Equal: '+',
  NumpadAdd: 'Num +', NumpadSubtract: 'Num −', NumpadDivide: 'Num /', NumpadMultiply: 'Num *', NumpadDecimal: 'Num .',
};
let layout: { get(code: string): string | undefined } | null = null;
/** Physical key code → what is printed on the user's key (AZERTY-aware where the browser tells us). */
export function keyName(code: string): string {
  const n = KEY_NAMES[code]; if (n) return n;
  const l = layout?.get(code); if (l) return l.toUpperCase();
  return code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ');
}
const PAD_LABELS: Record<PadBrand, string[]> = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'LS', 'RS', '↑', '↓', '←', '→'],
  ps: ['cross', 'circle', 'square', 'triangle', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'L3', 'R3', '↑', '↓', '←', '→'],
  nintendo: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'LS', 'RS', '↑', '↓', '←', '→'],
};
const brandOf = (id: string): PadBrand => (/054c|dualshock|dualsense|playstation|wireless controller/i.test(id) ? 'ps' : /057e|nintendo|switch|joy-con/i.test(id) ? 'nintendo' : 'xbox');

interface Slot {
  device: Device;
  last: DeviceKind; padIndex: number;
  held: Set<Action>; pressed: Set<Action>; released: Set<Action>;
  /** virtual buttons (touch, UI) currently held */
  virt: Set<Action>;
  ax: number; ay: number;          // analog stick this frame (y up)
  rx: number; ry: number;          // right stick this frame (y down)
  goal: { x: number; z: number } | null;
}
const mkSlot = (device: Device): Slot => ({ device, last: 'kbm', padIndex: -1, held: new Set(), pressed: new Set(), released: new Set(), virt: new Set(), ax: 0, ay: 0, rx: 0, ry: 0, goal: null });
/** `press` numbers the physical press: one key may mean several actions (Esc = cancel + pause), but it only ever does one thing */
interface Pulse { slot: number; action: Action; down: boolean; repeat: boolean; press?: number }

export class InputManager {
  slots: (Slot | null)[] = [mkSlot({ kind: 'auto' }), null, null, null];
  binds: Record<Scheme, Binds> = structuredClone(DEFAULT_BINDS);
  /** While true, gameplay and handlers get no presses (releases still arrive); `onNav` does. Set by the UI while a page is open. */
  menuMode = false;
  /** Floating touch stick, for the overlay to draw (CSS px). */
  readonly stick = { active: false, id: -1, ox: 0, oy: 0, x: 0, y: 0, r: 56 };
  /** Fraction of the screen width from the left where a touch starts the stick. */
  stickZone = 0.5;
  invertCam = false; vibrate = true;
  /** Slots with a radial menu open: their right stick points at its items instead of turning the camera. */
  readonly camLock = new Set<number>();
  /** Slots choosing between cards: their left stick and d-pad step through them (left/right/up/down), as in menus. */
  readonly stepping = new Set<number>();
  /** Photo mode: a page is open, yet the stage still turns, pans, zooms and takes clicks. */
  freeCam = false;
  /** Short click or tap on the stage (not a drag). Coordinates in CSS px. */
  onTap: ((x: number, y: number, kind: 'mouse' | 'touch') => void) | null = null;
  /** Mouse moved over the stage. */
  onHover: ((x: number, y: number) => void) | null = null;
  /** Menu navigation: direction, confirm, back, tabs. Fired only in menuMode. */
  onNav: ((n: 'up' | 'down' | 'left' | 'right' | 'confirm' | 'back' | 'tabNext' | 'tabPrev' | 'pause', slot: number) => void) | null = null;
  /** Menu confirm was let go: ends a press-and-hold. */
  onNavUp: ((slot: number) => void) | null = null;
  /** An unassigned device asked to join (pad: Start/A, keyboard right half: Enter). Return true to accept; then call `assign`. */
  onJoin: ((d: Device) => void) | null = null;
  onDeviceChange: ((slot: number, kind: DeviceKind) => void) | null = null;
  onPadLost: ((slot: number) => void) | null = null;
  readonly pointer = { x: 0, y: 0, down: false, over: false };

  private keys = new Set<string>();
  private queue: Pulse[] = []; private presses = 0; private spent = -1;
  private handlers: ActionHandler[] = [];
  private cam = { yaw: 0, zoom: 0, pitch: 0, px: 0, py: 0 };
  private padPrev = new Map<number, boolean[]>();
  private padNav = new Map<number, { x: number; y: number; t: number }>();
  private touches = new Map<number, { x: number; y: number; sx: number; sy: number; t: number; moved: boolean }>();
  private pinch = 0; private twist = 0; private mid = { x: 0, y: 0 };
  private drag: { id: number; x: number; y: number; sx: number; sy: number; btn: number; t: number; moved: boolean } | null = null;
  private off: (() => void)[] = [];
  private capture: ((code: string) => void) | null = null;

  constructor(readonly stage: HTMLElement) {
    const on = <K extends keyof WindowEventMap>(t: EventTarget, k: K | string, f: (e: any) => void, o?: AddEventListenerOptions): void => { t.addEventListener(k, f, o); this.off.push(() => t.removeEventListener(k, f, o)); };
    on(window, 'keydown', (e: KeyboardEvent) => this.key(e, true)); on(window, 'keyup', (e: KeyboardEvent) => this.key(e, false));
    on(window, 'blur', () => this.releaseAll());
    on(document, 'visibilitychange', () => { if (document.hidden) this.releaseAll(); });
    on(stage, 'contextmenu', (e) => e.preventDefault());
    on(stage, 'pointerdown', (e: PointerEvent) => this.pdown(e)); on(window, 'pointermove', (e: PointerEvent) => this.pmove(e));
    on(window, 'pointerup', (e: PointerEvent) => this.pup(e)); on(window, 'pointercancel', (e: PointerEvent) => this.pup(e, true));
    on(stage, 'wheel', (e: WheelEvent) => { e.preventDefault(); if (this.camOk) this.cam.zoom += Math.sign(e.deltaY) * Math.min(1, Math.abs(e.deltaY) / 60) * 0.06; }, { passive: false });
    on(window, 'gamepaddisconnected', (e: GamepadEvent) => { this.padPrev.delete(e.gamepad.index); this.slots.forEach((s, i) => { if (s && ((s.device.kind === 'pad' && s.device.index === e.gamepad.index) || (s.device.kind === 'auto' && s.last === 'pad' && s.padIndex === e.gamepad.index))) { this.letGo(s, i); this.onPadLost?.(i); } }); });
    stage.style.touchAction = 'none';
    (navigator as any).keyboard?.getLayoutMap?.().then((m: any) => { layout = m; }).catch(() => { /* not allowed in iframes */ });
    if (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches) this.slots[0]!.last = 'touch';
  }
  dispose(): void { this.off.forEach((f) => f()); this.off = []; }

  // ---- slots -------------------------------------------------------------------------------------------------
  assign(slot: number, device: Device): void { const s = mkSlot(device); s.last = device.kind === 'pad' ? 'pad' : this.slots[slot]?.last ?? 'kbm'; if (device.kind === 'kb') s.last = 'kbm'; if (device.kind === 'pad') s.padIndex = device.index; this.slots[slot] = s; this.onDeviceChange?.(slot, s.last); }
  unassign(slot: number): void { this.slots[slot] = null; }
  /** Back to one player on every device. */
  solo(): void { const last = this.slots[0]?.last ?? 'kbm'; this.slots = [mkSlot({ kind: 'auto' }), null, null, null]; this.slots[0]!.last = last; }
  /**
   * Couch set-up for `n` players when nobody has chosen devices: pads are handed out from the last player backwards,
   * the keyboard is split only when there are too few pads.
   */
  couchDefaults(n: number): Device[] {
    const pads = this.pads().map((p) => p.index); const out: Device[] = new Array(n); let kb: Device[] = [];
    if (pads.length >= n) return pads.slice(0, n).map((index) => ({ kind: 'pad', index }));
    kb = n - pads.length >= 2 ? [{ kind: 'kb', scheme: 'left' }, { kind: 'kb', scheme: 'right' }] : [{ kind: 'kb', scheme: 'left' }];
    let k = 0, p = 0; for (let i = 0; i < n; i++) out[i] = k < kb.length ? kb[k++] : { kind: 'pad', index: pads[p++] ?? 0 };
    return out;
  }
  isTaken(d: Device): boolean { return this.slots.some((s) => s && ((s.device.kind === 'pad' && d.kind === 'pad' && s.device.index === d.index) || (s.device.kind === 'kb' && d.kind === 'kb' && s.device.scheme === d.scheme))); }
  device(slot: number): DeviceKind { return this.slots[slot]?.last ?? 'kbm'; }
  /** Some hosts forbid gamepads in embedded pages: the call then throws, so ask once and remember the answer. */
  private padsOk = typeof navigator !== 'undefined' && !!navigator.getGamepads;
  pads(): Gamepad[] { if (!this.padsOk) return []; try { return navigator.getGamepads().filter((g): g is Gamepad => !!g && g.connected); } catch { this.padsOk = false; return []; } }

  // ---- reading -----------------------------------------------------------------------------------------------
  /** World-space movement for a camera yaw in degrees (0 = looking toward −Z). `pos` enables click-to-move goals. */
  move(slot: number, camYawDeg: number, pos?: { x: number; z: number }): MoveOut {
    const s = this.slots[slot]; if (!s || this.menuMode) return { mx: 0, mz: 0 };
    let x = (s.held.has('right') ? 1 : 0) - (s.held.has('left') ? 1 : 0) + s.ax, y = (s.held.has('up') ? 1 : 0) - (s.held.has('down') ? 1 : 0) + s.ay;
    if (s.device.kind === 'auto' && this.stick.active) { x += this.stick.x; y -= this.stick.y; }
    const l = Math.hypot(x, y);
    if (l > 0.05) { s.goal = null; const k = l > 1 ? 1 / l : 1, a = camYawDeg * DEG, c = Math.cos(a), n = Math.sin(a); x *= k; y *= k; return { mx: x * c - y * n, mz: -x * n - y * c }; }
    if (s.goal && pos) { const dx = s.goal.x - pos.x, dz = s.goal.z - pos.z, d = Math.hypot(dx, dz); if (d < 0.35) s.goal = null; else { const k = Math.min(1, d / 0.9) / d; return { mx: dx * k, mz: dz * k }; } }
    return { mx: 0, mz: 0 };
  }
  /** Click-to-move: walk in a straight line until there, or until the player steers. */
  moveTo(slot: number, goal: { x: number; z: number } | null): void { const s = this.slots[slot]; if (s) s.goal = goal; }
  /** Right stick of the slot's pad, screen space, magnitude 0..1 (y down). */
  aim(slot: number): { x: number; y: number } { const s = this.slots[slot]; return { x: s?.rx ?? 0, y: s?.ry ?? 0 }; }
  held(slot: number, a: Action): boolean { return !this.menuMode && !!this.slots[slot]?.held.has(a); }
  /** True for exactly one frame per press, even for presses shorter than a frame. */
  pressed(slot: number, a: Action): boolean { return !this.menuMode && !!this.slots[slot]?.pressed.has(a); }
  released(slot: number, a: Action): boolean { return !!this.slots[slot]?.released.has(a); }
  /** Camera wishes since the last call: degrees of yaw, and a zoom factor to multiply with. Pitch (degrees) and pan (CSS px) only come in `freeCam`. */
  takeCamera(): { yaw: number; zoom: number; pitch: number; px: number; py: number } { const c = { ...this.cam, yaw: this.cam.yaw * (this.invertCam ? -1 : 1), zoom: Math.exp(this.cam.zoom) }; this.cam = { yaw: 0, zoom: 0, pitch: 0, px: 0, py: 0 }; return c; }
  private get camOk(): boolean { return !this.menuMode || this.freeCam; }
  /** Virtual button from the touch overlay or a HUD click. */
  virtual(slot: number, a: Action, down: boolean): void { const s = this.slots[slot]; if (!s) return; if (down === s.virt.has(a)) return; if (down) s.virt.add(a); else s.virt.delete(a); this.queue.push({ slot, action: a, down, repeat: false }); }
  tap(slot: number, a: Action): void { this.virtual(slot, a, true); this.virtual(slot, a, false); }
  push(f: ActionHandler): () => void { this.handlers.push(f); return () => { const i = this.handlers.lastIndexOf(f); if (i >= 0) this.handlers.splice(i, 1); }; }
  rumble(slot: number, strong: number, ms: number): void {
    const s = this.slots[slot]; if (!this.vibrate || !s || s.last !== 'pad') return;
    const g = this.pads().find((p) => p.index === s.padIndex) as any; g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong * 0.6 })?.catch?.(() => { /* unsupported */ });
  }
  /** The key that picks number `n` (1–10) from a list for this player, or '' for those who have none. The right half of the keyboard has its numbers on the keypad. */
  number(slot: number, n: number): string { return this.device(slot) === 'kbm' ? this.glyph(slot, `slot${n}` as Action).label : ''; }
  glyph(slot: number, a: Action): Glyph {
    const s = this.slots[slot]; const kind = s?.last ?? 'kbm';
    if (kind === 'touch') return { kind: 'touch', label: '' };
    if (kind === 'pad') { const b = PAD[a]?.[0]; const g = this.pads().find((p) => p.index === s!.padIndex); const brand = g ? brandOf(g.id) : 'xbox'; if (b !== undefined) return { kind: 'pad', button: b, brand, label: PAD_LABELS[brand][b] }; }
    const code = this.binds[this.schemeOf(s)][a][0]; return { kind: 'key', label: code ? keyName(code) : '' };
  }
  /** Rebinding: the next physical key pressed is handed to `cb` instead of the game. Escape cancels with ''. */
  captureKey(cb: (code: string) => void): () => void { this.capture = cb; return () => { if (this.capture === cb) this.capture = null; }; }
  /** One key, one job, on both halves of the keyboard. Whoever loses its last key to `a` gets the one `a` had. */
  setBind(scheme: Scheme, a: Action, code: string): void {
    if (!code) return; const b = this.binds[scheme], had = b[a][0];
    for (const sc of scheme === 'solo' ? ['solo'] as const : ['left', 'right'] as const) { const x = this.binds[sc]; for (const k in x) if (k !== 'confirm' && !(sc === scheme && k === a) && x[k as Action].includes(code)) { const left = x[k as Action].filter((c) => c !== code); x[k as Action] = left.length || !had || had === code ? left : [had]; } }
    b[a] = [code, ...b[a].filter((c) => c !== code).slice(1)]; this.tieConfirm();
  }
  /** Menus and drafts take the interact key, and Enter whatever it is bound to: they can always be answered. */
  private tieConfirm(): void {
    const { solo, left, right } = this.binds, taken = Object.entries(left).filter(([k]) => k !== 'confirm').flatMap(([, v]) => v); left.confirm = [...left.interact];
    solo.confirm = [...new Set(['Enter', ...solo.interact])]; right.confirm = [...new Set([...['Enter', 'NumpadEnter'].filter((c) => !taken.includes(c)), ...right.interact])];
  }
  /** Binds from a save: whatever does not make sense, or would leave an action without a key, falls back to the default. */
  loadBinds(saved: unknown): void {
    this.resetBinds(); if (!saved || typeof saved !== 'object') return;
    for (const sc of ['solo', 'left', 'right'] as const) {
      const from = (saved as Record<string, unknown>)[sc], b = this.binds[sc]; if (!from || typeof from !== 'object') continue;
      for (const k in b) { const v = (from as Record<string, unknown>)[k]; if (!Array.isArray(v)) continue; const ok = v.filter((c): c is string => typeof c === 'string' && /^\w{1,24}$/.test(c) && !MODIFIER.test(c)).slice(0, 4); if (ok.length) b[k as Action] = ok; }
    }
    this.tieConfirm();
  }
  resetBinds(): void { this.binds = structuredClone(DEFAULT_BINDS); }

  // ---- frame ------------------------------------------------------------------------------------------------
  update(dt: number): void {
    for (const s of this.slots) if (s) { s.pressed.clear(); s.released.clear(); s.ax = s.ay = s.rx = s.ry = 0; }
    this.pollPads(dt);
    const q = this.queue; this.queue = [];
    for (const p of q) this.dispatch(p);
    if (!this.menuMode) for (const s of this.slots) if (s) { if (s.held.has('camLeft')) this.cam.yaw -= 90 * dt; if (s.held.has('camRight')) this.cam.yaw += 90 * dt; if (s.held.has('zoomIn')) this.cam.zoom -= 0.9 * dt; if (s.held.has('zoomOut')) this.cam.zoom += 0.9 * dt; }
  }
  releaseAll(): void {
    this.keys.clear(); this.stick.active = false; this.stick.id = -1; this.drag = null; this.touches.clear();
    this.slots.forEach((s, slot) => { if (s) this.letGo(s, slot); });
  }
  private letGo(s: Slot, slot: number): void { s.virt.clear(); for (const a of [...s.held]) this.queue.push({ slot, action: a, down: false, repeat: false }); }

  private dispatch(p: Pulse): void {
    const s = this.slots[p.slot]; if (!s) return;
    if (!p.down) { s.held.delete(p.action); s.released.add(p.action); }
    // the first action of a press that has an effect uses the press up: Esc closes the sign and does not hang it up again
    if (p.down && p.press !== undefined && p.press === this.spent) return; const was = this.menuMode, spend = (): void => { if (p.down && p.press !== undefined) this.spent = p.press; };
    if (!was || !p.down) for (let i = this.handlers.length - 1; i >= 0; i--) if (this.handlers[i](p.slot, p.action, p.down, p.repeat)) { spend(); return; }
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
  private schemeOf(s: Slot | null | undefined): Scheme { return s?.device.kind === 'kb' ? s.device.scheme : 'solo'; }
  private setLast(slot: number, k: DeviceKind): void { const s = this.slots[slot]; if (s && s.last !== k) { s.last = k; this.onDeviceChange?.(slot, k); } }

  private key(e: KeyboardEvent, down: boolean): void {
    const t = e.target as HTMLElement | null; const typing = !!t && (t.tagName === 'INPUT' && !/range|checkbox|radio/.test((t as HTMLInputElement).type) || t.tagName === 'TEXTAREA' || t.isContentEditable);
    if (down && (typing || e.ctrlKey || e.metaKey || e.altKey)) return;   // letting go always counts, or the hero walks on by himself
    if (this.capture && down) { e.preventDefault(); const c = this.capture; this.capture = null; c(e.code === 'Escape' ? '' : e.code); return; }
    // the press that joins does nothing else: it must not also push the button that happens to have the focus
    if (down && !e.repeat && this.onJoin && (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'ArrowUp') && !this.isTaken({ kind: 'kb', scheme: 'right' })) { e.preventDefault(); this.onJoin({ kind: 'kb', scheme: 'right' }); return; }
    let used = false; const press = ++this.presses, spare = (this.menuMode || e.code === 'Escape') && this.slots.every((s) => !s || s.device.kind === 'pad');   // everyone plays with a pad: the keyboard still works the pages, and Esc still pauses
    this.slots.forEach((s, slot) => {
      if (!s || (s.device.kind === 'pad' && !(spare && slot === 0))) return;
      const b = this.binds[this.schemeOf(s)];
      for (const k in b) {
        const a = k as Action; if (!b[a].includes(e.code)) continue; used = true;
        const act: Action = a === 'next' && e.shiftKey && e.code === 'Tab' ? 'prev' : a;
        if (down) { if (!spare) this.setLast(slot, 'kbm'); this.queue.push({ slot, action: act, down: true, repeat: e.repeat, press }); }
        else if (!b[a].some((c) => c !== e.code && this.keys.has(c))) this.queue.push({ slot, action: act, down: false, repeat: false });
      }
    });
    if (down) this.keys.add(e.code); else this.keys.delete(e.code);
    // keep browser shortcuts and native button activation out of the way of the game, but let real focus work in menus
    if (used && (!this.menuMode || /^Arrow|^Tab$|^Space$|^Enter$/.test(e.code))) { if (!(this.menuMode && e.code === 'Space')) e.preventDefault(); }
  }
  private pollPads(dt: number): void {
    for (const g of this.pads()) {
      const prev = this.padPrev.get(g.index) ?? []; const now = g.buttons.map((b) => b.pressed || b.value > 0.5); this.padPrev.set(g.index, now);
      let slot = this.slots.findIndex((s) => s?.device.kind === 'pad' && s.device.index === g.index);
      if (slot < 0 && this.slots[0]?.device.kind === 'auto') slot = 0;
      if (slot < 0) { if ((now[9] && !prev[9]) || (now[0] && !prev[0])) this.onJoin?.({ kind: 'pad', index: g.index }); continue; }
      const s = this.slots[slot]!; const dz = 0.18; const st = (x: number, y: number): [number, number] => { const l = Math.hypot(x, y); if (l < dz) return [0, 0]; const k = Math.min(1, (l - dz) / (0.92 - dz)) / l; return [x * k, y * k]; };
      const [lx, ly] = st(g.axes[0] ?? 0, g.axes[1] ?? 0), [rx, ry] = st(g.axes[2] ?? 0, g.axes[3] ?? 0);
      if (lx || ly || rx || ry || now.some(Boolean)) { s.padIndex = g.index; this.setLast(slot, 'pad'); }
      if (this.onJoin && s.device.kind === 'auto' && now[9] && !prev[9]) this.onJoin({ kind: 'pad', index: g.index });
      s.ax += lx; s.ay -= ly; s.rx = rx; s.ry = ry; if (this.camOk && !this.camLock.has(slot)) { this.cam.yaw += rx * 110 * dt; this.cam.zoom += ry * 0.9 * dt; }
      const base = (this.presses += 20) - 20;   // one press number per button
      for (const k in PAD) { const a = k as Action; for (const b of PAD[a]!) { if (now[b] && !prev[b]) this.queue.push({ slot, action: a, down: true, repeat: false, press: base + b }); else if (!now[b] && prev[b]) this.queue.push({ slot, action: a, down: false, repeat: false }); } }
      if (this.menuMode || this.stepping.has(slot)) {
        // d-pad and stick as repeating navigation
        const n = this.padNav.get(g.index) ?? { x: 0, y: 0, t: 0 }; let x = (now[15] ? 1 : 0) - (now[14] ? 1 : 0), y = (now[13] ? 1 : 0) - (now[12] ? 1 : 0);
        if (!x && !y) { if (Math.abs(lx) > 0.55 && Math.abs(lx) > Math.abs(ly)) x = Math.sign(lx); else if (Math.abs(ly) > 0.55) y = Math.sign(ly); }
        if (x !== n.x || y !== n.y) { n.x = x; n.y = y; n.t = 0.38; if (x || y) this.nav(slot, x, y, false); } else if (x || y) { n.t -= dt; if (n.t <= 0) { n.t = 0.11; this.nav(slot, x, y, true); } }
        this.padNav.set(g.index, n);
      }
    }
  }
  private nav(slot: number, x: number, y: number, repeat: boolean): void { this.queue.push({ slot, action: x > 0 ? 'right' : x < 0 ? 'left' : y > 0 ? 'down' : 'up', down: true, repeat }); this.queue.push({ slot, action: x > 0 ? 'right' : x < 0 ? 'left' : y > 0 ? 'down' : 'up', down: false, repeat: false }); }

  // ---- pointer ----------------------------------------------------------------------------------------------
  private pdown(e: PointerEvent): void {
    this.pointer.x = e.clientX; this.pointer.y = e.clientY;
    if (e.pointerType === 'touch') {
      this.setLast(0, 'touch');
      const inZone = e.clientX < innerWidth * this.stickZone;
      if (!this.menuMode && !this.stick.active && inZone) { Object.assign(this.stick, { active: true, id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }); }
      this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false });
      this.pinch = 0;
    } else {
      this.setLast(0, 'kbm'); this.pointer.down = e.button === 0;
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, btn: e.button, t: performance.now(), moved: false };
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
    this.pointer.x = e.clientX; this.pointer.y = e.clientY; this.pointer.over = e.target === this.stage || this.stage.contains(e.target as Node);
    if (this.pointer.over) this.onHover?.(e.clientX, e.clientY);
    const d = this.drag; if (!d || d.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 5) d.moved = true;
    if (d.moved && this.freeCam) { if (d.btn === 0) { this.cam.yaw -= (e.clientX - d.x) * 0.28; this.cam.pitch += (e.clientY - d.y) * 0.2; } else { this.cam.px += e.clientX - d.x; this.cam.py += e.clientY - d.y; } }
    else if ((d.btn === 2 || d.btn === 1) && d.moved && !this.menuMode) this.cam.yaw -= (e.clientX - d.x) * 0.28;
    d.x = e.clientX; d.y = e.clientY;
  }
  private pup(e: PointerEvent, cancelled = false): void {
    if (e.pointerType === 'touch') {
      const t = this.touches.get(e.pointerId); this.touches.delete(e.pointerId); this.pinch = 0;
      if (this.stick.id === e.pointerId) { this.stick.active = false; this.stick.id = -1; this.stick.x = this.stick.y = 0; }
      if (t && !t.moved && !cancelled && performance.now() - t.t < 350 && this.camOk) this.onTap?.(e.clientX, e.clientY, 'touch');
      return;
    }
    this.pointer.down = false; const d = this.drag; this.drag = null;
    if (d && !d.moved && !cancelled && d.btn === 0 && performance.now() - d.t < 400 && this.camOk) this.onTap?.(e.clientX, e.clientY, 'mouse');
  }
}
