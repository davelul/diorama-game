/** The monsters as they are at night: numbers for the crowd. Names and families are the same as in the tower game (src/content/enemies.ts). Behaviour: sim/foes.ts, bosses: sim/bosses.ts. */
import type { L } from '@/core/i18n';
import { l } from '@/content/text';
import type { EnemyId } from '../types';

/** how it moves and what one can learn about it */
export type Mind = 'walk' | 'weave' | 'march' | 'flutter' | 'roll' | 'flank' | 'case' | 'burrow' | 'spit' | 'mend' | 'dive' | 'charge' | 'jump' | 'flock' | 'drop' | 'swoop' | 'guard' | 'veil' | 'fuse' | 'boss';
export interface PestDef {
  hp: number; speed: number; r: number; /** pushes are divided by it */ mass: number; /** what its touch costs */ dmg: number; armour: number; /** worth in glimmers */ xp: number; mind: Mind;
  alt: number; /** its share of the head-count: 1 = a goblin */ cost: number; /** how much of slows and stuns it feels */ cc: number;
  /** for the album: what it does at night and what helps */ habit: L;
}
const P = (hp: number, speed: number, r: number, mass: number, dmg: number, xp: number, mind: Mind, cost: number, habit: L, more: Partial<PestDef> = {}): PestDef => ({ hp, speed, r, mass, dmg, xp, mind, cost, habit, armour: 0, alt: 0, cc: 1, ...more });
export const PESTS: Record<EnemyId, PestDef> = {
  silverfish: P(5, 4.1, 0.32, 0.5, 5, 1, 'weave', 0.5, l('Comes at a run, in curves. One of them is nothing. It is never one of them.', 'Kommer løpende, i svinger. Én av dem er ingenting. Det er aldri én av dem.')),
  beetle: P(10, 2.35, 0.5, 1, 7, 1, 'walk', 1, l('Walks straight at the light. Has no other ideas.', 'Går rett mot lyset. Har ingen andre ideer.')),
  dustbunny: P(20, 2.05, 0.7, 1.3, 8, 2, 'walk', 1.6, l('Comes apart into three. Best done at a distance.', 'Deler seg i tre. Gjøres best på avstand.')),
  dustling: P(5, 3.1, 0.36, 0.5, 5, 1, 'weave', 0.4, l('A third of a slime, in twice the hurry.', 'En tredel av en slimklump, med dobbelt så dårlig tid.')),
  moth: P(8, 3.1, 0.5, 0.6, 6, 1, 'flutter', 0.8, l('Flies over walls and water, never quite straight. Is not good at landing.', 'Flyr over murer og vann, aldri helt rett. Er ikke god til å lande.'), { alt: 1.5 }),
  pillbug: P(24, 1.9, 0.6, 2.4, 10, 3, 'roll', 2, l('Curls up, then rolls in a straight line. Curled, it hardly feels a thing. Step aside, and hit it when it opens.', 'Krøller seg sammen og ruller rett fram. Sammenkrøllet merker den nesten ingenting. Gå til side, og slå når den åpner seg.'), { armour: 2 }),
  ant: P(7, 2.75, 0.38, 0.7, 6, 1, 'march', 0.6, l('Keeps in step with the one beside it. A row of spears is a wall. Look for the gap.', 'Går i takt med den ved siden av. En rekke spyd er en vegg. Se etter åpningen.')),
  earwig: P(22, 3.7, 0.5, 1, 11, 2, 'flank', 1.8, l('Walks around you at a polite distance, then comes from the side you are not looking at.', 'Går rundt deg på høflig avstand og kommer så fra den siden du ikke ser på.')),
  larva: P(18, 1.7, 0.5, 1.2, 8, 2, 'case', 1.6, l('The barrel takes the first blows. Without it, it runs.', 'Tønna tar de første slagene. Uten den løper den.')),
  woodworm: P(26, 2.3, 0.5, 1.2, 12, 3, 'burrow', 2, l('Goes under and comes up where you stand. The ground says so beforehand. Move.', 'Går under jorda og kommer opp der du står. Bakken sier fra på forhånd. Flytt deg.'), { armour: 1 }),
  weevil: P(22, 2.1, 0.55, 1.2, 7, 3, 'spit', 2, l('Keeps its distance and throws tar. It stops to take aim, and that is your chance.', 'Holder avstand og kaster tjære. Den stopper for å sikte, og det er sjansen din.')),
  mold: P(70, 1.25, 0.8, 3, 9, 5, 'mend', 3, l('Slow. Mends whatever walks beside it, and leaves a cloud where it falls. Take it first, but not up close.', 'Treg. Lapper sammen det som går ved siden av, og legger igjen en sky der den faller. Ta den først, men ikke på nært hold.')),
  hornet: P(30, 3.3, 0.55, 0.9, 13, 4, 'dive', 2.6, l('Hangs in the air, picks a line and flies it. The line is drawn on the ground for you.', 'Henger i lufta, velger en linje og flyr den. Linja er tegnet på bakken for deg.'), { alt: 1.8, armour: 1 }),
  stag: P(190, 1.65, 1, 7, 13, 14, 'charge', 7, l('Lowers its horns, waits a moment, and storms. Whatever stands behind you gets it instead.', 'Senker hornene, venter et øyeblikk og stormer. Det som står bak deg, får støyten i stedet.'), { armour: 4, cc: 0.6 }),
  spiderling: P(5, 3.6, 0.3, 0.4, 5, 1, 'jump', 0.4, l('Stops, crouches, jumps. Some of them leave a web behind to keep you company.', 'Stopper, huker seg ned, hopper. Noen av dem legger igjen et spinn så du ikke skal være alene.')),
  spider: P(1500, 1.9, 1.5, 30, 20, 60, 'boss', 1, l('Webs in a fan, then a leap to where you are. Stay out of the threads, and move when her shadow does.', 'Spinn i vifte, så et sprang dit du er. Hold deg unna trådene, og flytt deg når skyggen hennes gjør det.'), { cc: 0.3, armour: 2 }),
  centipede: P(1650, 2.3, 1.1, 30, 18, 60, 'boss', 1, l('Runs in long lines and throws its tail around. Curls up when it has had enough, and that is when it sheds its plates.', 'Løper i lange linjer og slenger halen rundt seg. Krøller seg sammen når den har fått nok, og da mister den platene.'), { cc: 0.3, armour: 4 }),
  mouse: P(1900, 2.0, 1.9, 60, 21, 60, 'boss', 1, l('Jumps, and the ground jumps with him. Then he eats something and feels better. Interrupt the meal.', 'Hopper, og bakken hopper med. Så spiser han litt og blir bedre. Forstyrr måltidet.'), { cc: 0.3 }),
  hawkmoth: P(1600, 2.6, 1.6, 30, 20, 60, 'boss', 1, l('Dives along a line, beats up dust, and puts out every light but yours for a while.', 'Stuper langs en linje, virvler opp støv og slukker alle lys unntatt ditt en stund.'), { cc: 0.3, armour: 1, alt: 2.2 }),
  // ---- those who came last
  bats: P(4, 3.5, 0.3, 0.35, 5, 1, 'flock', 0.35, l('Sweep over you and come back. Do not chase them. They will be here in a moment.', 'Feier over deg og kommer tilbake. Ikke løp etter. De er her igjen straks.'), { alt: 1.5 }),
  balloon: P(90, 1.5, 1, 4, 8, 8, 'drop', 4, l('Hangs just out of the way and lets goblins down. Three loads. Shoot it, then step aside.', 'Henger litt unna og slipper ned gobliner. Tre lass. Skyt den, og gå til side.'), { alt: 2.4, cc: 0.8 }),
  wyvern: P(120, 2.9, 0.9, 5, 14, 11, 'swoop', 6, l('Circles, then swoops in a straight line. Afterwards it has to sit down for a moment.', 'Kretser og stuper så i rett linje. Etterpå må den sette seg litt.'), { armour: 3, alt: 2, cc: 0.6 }),
  knight: P(46, 1.7, 0.65, 3.4, 9, 4, 'guard', 2.6, l('Always has the door toward you. It turns slowly. You do not.', 'Har alltid døra mot deg. Den snur seg sakte. Det gjør ikke du.'), { armour: 1 }),
  shade: P(16, 3.2, 0.45, 0.7, 10, 2, 'veil', 1.5, l('You see it only in your own light. Before that, two eyes and cold footprints.', 'Du ser den bare i ditt eget lys. Før det: to øyne og kalde fotspor.')),
  sapper: P(12, 3, 0.45, 0.8, 14, 2, 'fuse', 1.6, l('Runs at you with a lit keg. Fell it while it is still among its friends.', 'Løper mot deg med en tent kagge. Fell den mens den ennå er blant venner.')),
  dragon: P(1750, 2.4, 1.7, 45, 20, 60, 'boss', 1, l('Breathes in a fan, lands hard, and calls her bats. When she lands, she needs a breath. Use it.', 'Blåser i vifte, lander hardt og roper på flaggermusene. Når hun har landet, må hun hente pusten. Bruk det.'), { cc: 0.3, armour: 2, alt: 2.2 }),
};
/** nobody walks faster than this, however late it is: a figure can always walk away (rushes, which are announced, are another matter) */ export const FASTEST = 5.2;
/** announced blows (lanes and circles) of ordinary pests at one figure: so many at a time, one more from `late` on, and at least `gap` seconds between two */ export const AIMS = { most: 3, late: 720, gap: 0.35 };
/** A crowned one: larger, tougher, carries a chest. Heavy ones grow less. */
export const FINE = { hp: 9, heavyHp: 3.2, scale: 1.55, heavyScale: 1.25, dmg: 1.35, speed: 1.06, mass: 3, xp: 8, cc: 0.6 };
/** The golden thief. */ export const THIEF = { hp: 16, scale: 1.3, speed: 1.25, gold: 60 };
/** Whoever winds up for one of these has made up their mind: a straight line, so fast (units a second), for so long (seconds). Guests' screens (net/foes.ts) reckon with the same table. */
export const RUSHES = { hornet: [15.5, 0.75], stag: [12.5, 1], wyvern: [14, 0.95] } as const satisfies Partial<Record<EnemyId, readonly [fast: number, secs: number]>>;
/** The door of a knight: hits that come from within 70 degrees of where it faces count so little, and it turns no faster than this (radians a second). It is down while the knight is stunned, frozen or asleep. */
export const DOOR = { cos: 0.342, mul: 0.3, turn: 1.6 };
/** A shade is out of sight unless a figure is this near, it has been hit this lately, or it burns. Hidden ones are in a greater hurry. The screens of guests work it out from the same three. */
export const VEIL = { near: 5, after: 0.8, hidden: 3.9 };
/** The keg: how near it has to come, how long it may run before it goes off by itself, how long one is warned; r of the bang, what it does to other monsters in goblins' health (felled first: a little less), how long it takes to go off after its bearer fell, and how many may go off in one step. */
export const KEG = { near: 1.7, patience: 9, warn: 0.75, r: 2.1, own: 1.8, felled: 1.44, after: 0.25, most: 5 };
/** whom nothing that is thrown or shot may choose: known to everybody from where the figures stand and when it was hit */
export const veiled = (type: EnemyId, burning: boolean, sinceHit: number, nearest: number): boolean => type === 'shade' && !burning && sinceHit >= VEIL.after && nearest > VEIL.near;
