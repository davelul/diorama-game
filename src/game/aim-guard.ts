/** What the Aimer has to know about the tower game. Its counterpart for the night is swarm/aim-night.ts. */
import type { AimerWorld } from './aimer';
import type { LevelDef } from '@/levels/types';
import { elementOf } from '@/content/towers';
import { foesOf, friendsOf, groundOf, towersOf } from '@/sim/foes';
import type { Aim, Landing } from '@/sim/landing';
import { ELEMENTS, elCode, type ElementId, type Form, type GameState, type Hero, type ZoneKind } from '@/sim/types';
import type { Session } from './session';

export interface GuardAim {
  /** may be exchanged while the run goes on, so it is asked for every time */ session(): Session; def: LevelDef;
  /** the point under the mouse, and the line of sight through it at a height of the world */ point(): Aim | null; ray(y: number): Aim | null;
  /** page, photo, cards, ring, end of the run */ blocked(): boolean;
  /** whose a click on the ground is (controls.md, 3.6) */ press?(): 'attack' | 'world' | 'late';
}
export function guardWorld(o: GuardAim): AimerWorld {
  const me = (): Hero | null => { const s = o.session(), h = s.state.heroes[s.slot]; return h && h.state === 'alive' ? h : null; };
  const gun = { last: 0, period: 0 };
  return {
    hero: me,
    left: (k) => { const h = me(); return !h ? 99 : k === 'r' ? (h.rCharge >= 1 ? 0 : 99) : h[`${k}N`] > 0 ? 0 : h[`${k}Cd`]; },
    ready: (k) => { const h = me(); return !h ? 0 : k === 'r' ? Math.min(1, h.rCharge) : h[`${k}N`] > 0 || h[`${k}CdMax`] <= 0 ? 1 : 1 - h[`${k}Cd`] / h[`${k}CdMax`]; },
    rank: (k) => me()?.[`${k}R`] ?? 0, form: (k) => (me()?.[`${k}F`] ?? 0) as Form, range: () => me()?.range ?? 0,
    foes: (sec) => foesOf(o.session().state, o.def, sec), towers: () => towersOf(o.session().state), friends: () => friendsOf(o.session().state, o.session().slot),
    get ground() { return groundOf(o.def, o.session().state.towers); },
    aimPoint: o.point, rayAt: o.ray, blocked: o.blocked,
    send: (c) => { const s = o.session(); s.send(s.slot, { t: 'cast', ...c }); },
    press: o.press, weapon: () => { const h = me(); gun.last = h?.shotT ?? 0; gun.period = h?.shotPeriod ?? 0; return gun; },
    get lag() { return (o.session() as { lag?: number }).lag ?? 0; },
  };
}

/** what lies on the ground and can be eaten (sim/heroes/embla.ts, DISH) */
const DISH: Partial<Record<ZoneKind, ElementId>> = { fire: 'fire', flamewall: 'fire', frost: 'frost', winter: 'frost', ice: 'frost', static: 'storm', thunder: 'storm', thicket: 'wild' };
/** What Embla's dragon would get to eat there: the nearest mark, burning patch or tower in the ring, '' = nothing, then it coughs. Asks in the order the rules do (sim/heroes/embla.ts, gulp). */
export function tasteAt(s: GameState, l: Landing): ElementId | '' {
  let el: ElementId | '' = '', bd = l.r; for (const e of s.enemies) { const d = Math.hypot(e.x - l.x, e.z - l.z) - 0.45 * e.scale; if (e.mark > 0 && d <= l.r && (d < bd || !el)) { bd = Math.max(0, d); el = ELEMENTS[e.mark] as ElementId; } }
  for (const z of s.zones) { const e = DISH[z.kind], d = Math.max(0, Math.hypot(z.x - l.x, z.z - l.z) - Math.max(z.r, z.len / 2)); if (e && z.t < z.dur && d < bd) { bd = d; el = e; } }
  for (const t of s.towers) { const d = Math.max(0, Math.hypot(t.x - l.x, t.z - l.z) - 1), e = elementOf(t); if (elCode(e) > 0 && d < bd) { bd = d; el = e; } } return el;
}
