/**
 * What the pointer itself says while one plays, in both games: the cursor, how many monsters are in what one is aiming, and why nothing came of a press (docs/round4/controls.md, 9.5, 10.1, 11).
 * It reads the board the Aimer writes on (view/boards.ts) and decides nothing.
 */
import type { InputManager } from '@/core/input';
import type { ElementId } from '@/sim/types';
import { shapeOf } from '@/content/shapes';
import { abilityOf } from '@/content/heroes';
import type { HeroId } from '@/sim/types';
import { aimUi } from '@/view/boards';
import './style/pointer.css';
import { h, t } from './dom';
import { elementIcon } from './icons/towers';
import { S } from './strings';
import { cursorClass, type Cursor } from './style/cursors';

export interface PointerNow {
  /** a run is on and neither page nor cards lie over it */ run: boolean;
  /** over something a click is for: a site, a gadget */ hand: boolean;
  /** a ring of choices is open: the plain arrow of the system */ plain: boolean;
  hero: HeroId | null; /** what the dragon would get to eat there (Embla's Swallow): stands in place of the number */ taste: ElementId | '';
  /** a place on the ground on the picture, CSS px; null = not in it */ at(x: number, z: number): { x: number; y: number } | null;
}
const OFF: PointerNow = { run: false, hand: false, plain: false, hero: null, taste: '', at: () => null };
/** px right of and below the pointer; on glass so far above the finger, rem; beside a landing on a pad */ const BY = 18, OVER = 3.5;
/** how long a word stays, seconds */ const SAID = 0.9;

export class PointerMark {
  private cls = ''; private num: HTMLElement; private word: HTMLElement; private shown = ''; private no = -1; private said = 0; private grab = false; private finger: { id: number; x: number; y: number } | null = null; private last = { x: 0, y: 0, id: -1 };
  constructor(private root: HTMLElement, private input: InputManager) {
    this.num = h('div.ptr.ptr-n.num', { 'aria-hidden': 'true', hidden: true }); this.word = h('div.ptr.ptr-w', { role: 'status', hidden: true }); root.prepend(this.num, this.word);
    const mid = (e: PointerEvent): void => { if (e.pointerType === 'mouse') this.grab = (e.buttons & 4) !== 0; else if (e.pointerType === 'touch') { if (e.type === 'pointerdown') { this.last = { x: e.clientX, y: e.clientY, id: e.pointerId }; } if (this.finger?.id === e.pointerId) { this.finger.x = e.clientX; this.finger.y = e.clientY; } } };
    for (const k of ['pointerdown', 'pointermove', 'pointerup'] as const) addEventListener(k, mid, { capture: true, passive: true });
  }
  private wear(k: Cursor | ''): void { const c = k ? cursorClass(k) : ''; if (c === this.cls) return; const st = this.input.stage, off = cursorClass('off'); if (this.cls) { st.classList.remove(this.cls); this.root.classList.remove(off); } this.cls = c; if (c) st.classList.add(c); if (c === off) this.root.classList.add(off); }
  private look(o: PointerNow): Cursor | '' {
    if (!o.run) return ''; const u = aimUi; if (this.input.device(0) !== 'kbm') return 'off'; if (this.grab) return 'grab'; if (o.plain) return '';
    if (u.slot) return u.spec && (u.spec.shape === 'unit' || u.spec.shape === 'tower') && !u.l?.id ? 'none' : 'cast';
    return o.hand ? 'hand' : u.more?.atk === 2 ? (u.lock ? 'lock' : 'fire') : u.lock ? 'lock' : 'aim';
  }
  /** Once a frame. Without a word: no run is on. */
  update(dt: number, now: Partial<PointerNow> = {}): void {
    const o = { ...OFF, ...now }, u = aimUi, M = u.more; this.wear(this.look(o)); const d = u.device, P = this.input.pointer;
    // ---- how many
    const on = o.run && u.slot > 0 && !!M && M.t > 0.09 && u.state !== 'drop', text = !on ? '' : o.taste ? o.taste : u.n > 1 ? String(u.n) : '';
    if (!u.slot || d !== 'touch') this.finger = null; else if (!this.finger && this.last.id >= 0) this.finger = { ...this.last };
    if (text !== this.shown) { this.shown = text; this.num.hidden = !text; if (o.taste && text) this.num.innerHTML = elementIcon(o.taste); else this.num.textContent = text; }
    if (text) { let x = P.x + BY, y = P.y + BY; if (d === 'touch' && this.finger) { const r = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; x = this.finger.x - 0.75 * r; y = this.finger.y - OVER * r - 1.5 * r; } else if (d !== 'kbm') { const q = u.l && o.at(u.l.x, u.l.z); if (q) { x = q.x + BY; y = q.y + BY; } else this.num.hidden = true; } this.num.style.transform = `translate(${Math.round(Math.max(4, x))}px,${Math.round(Math.max(4, y))}px)`; }
    // ---- why not
    const no = M?.no; if (no) { if (this.no >= 0 && no.n > this.no && o.run && d === 'kbm' && P.seen) this.say(no.slot, no.why, o.hero); this.no = no.n; }
    if (this.said > 0) { this.said -= dt; if (this.said <= 0 || !o.run) { this.said = 0; this.word.hidden = true; } else this.word.style.transform = `translate(${Math.round(P.x)}px,${Math.round(P.y)}px) translate(-50%,calc(-100% - 1.5rem))`; }
  }
  /** Not ready yet has no word: the tile shakes, and one sees the number on it. */
  private say(slot: 'a' | 'b' | 'c' | 'r', why: 'locked' | 'cooldown' | 'target', hero: HeroId | null): void {
    if (why === 'cooldown' || !hero) return; const T = S.row, tower = why === 'target' && shapeOf(abilityOf(hero, slot).id, 0, 1).shape === 'tower'; this.word.textContent = t(why === 'locked' ? T.locked : tower ? T.targetTower : T.target); this.word.hidden = false; this.said = SAID;
    this.word.getAnimations?.().forEach((a) => { a.cancel(); a.play(); });
  }
  clear(): void { this.update(0); this.finger = null; this.no = -1; }
}
