/** What the Aimer has to know about the tower game. Its counterpart for the night is swarm/aim-night.ts. */
import type { AimerWorld } from './aimer';
import type { LevelDef } from '@/levels/types';
import { foesOf, friendsOf, groundOf, towersOf } from '@/sim/foes';
import type { Aim } from '@/sim/landing';
import type { Form, Hero } from '@/sim/types';
import type { Session } from './session';

export interface GuardAim {
  /** may be exchanged while the run goes on, so it is asked for every time */ session(): Session; def: LevelDef;
  /** the point under the mouse, and the line of sight through it at a height of the world */ point(): Aim | null; ray(y: number): Aim | null;
  /** page, photo, cards, ring, end of the run */ blocked(): boolean;
}
export function guardWorld(o: GuardAim): AimerWorld {
  const me = (): Hero | null => { const s = o.session(), h = s.state.heroes[s.slot]; return h && h.state === 'alive' ? h : null; };
  return {
    hero: me,
    left: (k) => { const h = me(); return !h ? 99 : k === 'r' ? (h.rCharge >= 1 ? 0 : 99) : h[`${k}N`] > 0 ? 0 : h[`${k}Cd`]; },
    ready: (k) => { const h = me(); return !h ? 0 : k === 'r' ? Math.min(1, h.rCharge) : h[`${k}N`] > 0 || h[`${k}CdMax`] <= 0 ? 1 : 1 - h[`${k}Cd`] / h[`${k}CdMax`]; },
    rank: (k) => me()?.[`${k}R`] ?? 0, form: (k) => (me()?.[`${k}F`] ?? 0) as Form, range: () => me()?.range ?? 0,
    foes: (sec) => foesOf(o.session().state, o.def, sec), towers: () => towersOf(o.session().state), friends: () => friendsOf(o.session().state, o.session().slot),
    get ground() { return groundOf(o.def, o.session().state.towers); },
    aimPoint: o.point, rayAt: o.ray, blocked: o.blocked,
    send: (c) => { const s = o.session(); s.send(s.slot, { t: 'cast', ...c }); },
    get lag() { return (o.session() as { lag?: number }).lag ?? 0; },
  };
}
