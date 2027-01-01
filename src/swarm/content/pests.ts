/** The pests as they are at night: numbers for the crowd. Names, Latin and labels are the same specimens as in the tower game (src/content/enemies.ts). Behaviour: sim/foes.ts, bosses: sim/bosses.ts. */
import type { L } from '@/core/i18n';
import { l } from '@/content/text';
import type { EnemyId } from '../types';
import { perPest } from '@/content/standins';

/** how it moves and what one can learn about it */
export type Mind = 'walk' | 'weave' | 'march' | 'flutter' | 'roll' | 'flank' | 'case' | 'burrow' | 'spit' | 'mend' | 'dive' | 'charge' | 'jump' | 'boss';
export interface PestDef {
  hp: number; speed: number; r: number; /** pushes are divided by it */ mass: number; /** what its touch costs */ dmg: number; armour: number; /** worth in glimmers */ xp: number; mind: Mind;
  alt: number; /** its share of the head-count: 1 = a beetle */ cost: number; /** how much of slows and stuns it feels */ cc: number;
  /** for the album: what it does at night and what helps */ habit: L;
}
const P = (hp: number, speed: number, r: number, mass: number, dmg: number, xp: number, mind: Mind, cost: number, habit: L, more: Partial<PestDef> = {}): PestDef => ({ hp, speed, r, mass, dmg, xp, mind, cost, habit, armour: 0, alt: 0, cc: 1, ...more });
export const PESTS: Record<EnemyId, PestDef> = perPest({
  silverfish: P(5, 4.1, 0.32, 0.5, 5, 1, 'weave', 0.5, l('Comes at a run, in curves. One of them is nothing. It is never one of them.', 'Kommer løpende, i svinger. Én av dem er ingenting. Det er aldri én av dem.')),
  beetle: P(10, 2.35, 0.5, 1, 7, 1, 'walk', 1, l('Walks straight at the light. Has no other ideas.', 'Går rett mot lyset. Har ingen andre ideer.')),
  dustbunny: P(20, 2.05, 0.7, 1.3, 8, 2, 'walk', 1.6, l('Comes apart into three. Best done at a distance.', 'Går i tre deler. Gjøres best på avstand.')),
  dustling: P(5, 3.1, 0.36, 0.5, 5, 1, 'weave', 0.4, l('A third of a Dust Bunny, with twice the hurry.', 'En tredel av en hybelkanin, med dobbelt så dårlig tid.')),
  moth: P(8, 3.1, 0.5, 0.6, 6, 1, 'flutter', 0.8, l('Flies over walls and water, never quite straight. The light on your back is all it thinks about.', 'Flyr over murer og vann, aldri helt rett. Lyset på ryggen din er det eneste den tenker på.'), { alt: 1.5 }),
  pillbug: P(24, 1.9, 0.6, 2.4, 10, 3, 'roll', 2, l('Curls up, then rolls in a straight line. Curled, it hardly feels a thing. Step aside, and hit it when it uncurls.', 'Krøller seg sammen og ruller så rett fram. Sammenkrøllet merker den nesten ingenting. Gå til side, og slå når den retter seg ut.'), { armour: 2 }),
  ant: P(7, 2.75, 0.38, 0.7, 6, 1, 'march', 0.6, l('Keeps in step with the ant beside it. A row of ants is a wall; look for the gap.', 'Går i takt med mauren ved siden av. En rekke maur er en vegg; se etter åpningen.')),
  earwig: P(22, 3.7, 0.5, 1, 11, 2, 'flank', 1.8, l('Walks around you at a polite distance, then comes from the side you are not looking at.', 'Går rundt deg på høflig avstand og kommer så fra den siden du ikke ser på.')),
  larva: P(18, 1.7, 0.5, 1.2, 8, 2, 'case', 1.6, l('The case takes the first blows. Without it, it runs.', 'Ullkappen tar de første slagene. Uten den løper den.')),
  woodworm: P(26, 2.3, 0.5, 1.2, 12, 3, 'burrow', 2, l('Goes under and comes up where you stand. The ground says so beforehand. Move.', 'Går under jorda og kommer opp der du står. Bakken sier fra på forhånd. Flytt deg.'), { armour: 1 }),
  weevil: P(22, 2.1, 0.55, 1.2, 7, 3, 'spit', 2, l('Keeps its distance and spits paste. It stops to take aim, which is your chance.', 'Holder avstand og spytter klister. Den stopper for å sikte, og det er sjansen din.')),
  mold: P(70, 1.25, 0.8, 3, 9, 5, 'mend', 3, l('Slow. Mends whatever walks beside it, and leaves a cloud where it falls. Take it first, but not up close.', 'Treg. Lapper sammen det som går ved siden av, og legger igjen en sky der den faller. Ta den først, men ikke på nært hold.')),
  hornet: P(30, 3.3, 0.55, 0.9, 13, 4, 'dive', 2.6, l('Hangs in the air, picks a line, and flies it. The line is drawn on the ground for you.', 'Henger i lufta, velger en linje og flyr den. Linja er tegnet på bakken for deg.'), { alt: 1.8, armour: 1 }),
  stag: P(190, 1.65, 1, 7, 13, 14, 'charge', 7, l('Lowers its horns, waits a moment, and charges. Whatever stands behind you gets it instead.', 'Senker hornene, venter et øyeblikk og stormer. Det som står bak deg, får støyten i stedet.'), { armour: 4, cc: 0.6 }),
  spiderling: P(5, 3.6, 0.3, 0.4, 5, 1, 'jump', 0.4, l('Stops, crouches, jumps. Some of them leave a web behind to keep you company.', 'Stopper, huker seg ned, hopper. Noen av dem legger igjen et spinn så du ikke skal være alene.')),
  spider: P(1500, 1.9, 1.5, 30, 20, 60, 'boss', 1, l('Webs in a fan, then a leap to where you are. Stay out of the threads, and move when her shadow does.', 'Spinn i vifte, så et sprang dit du er. Hold deg unna trådene, og flytt deg når skyggen hennes gjør det.'), { cc: 0.3, armour: 2 }),
  centipede: P(1650, 2.3, 1.1, 30, 18, 60, 'boss', 1, l('Runs in long lines and throws its tail around. Curls up when it has had enough, and that is when it sheds its plates.', 'Løper i lange linjer og slenger halen rundt seg. Krøller seg sammen når den har fått nok, og da mister den platene.'), { cc: 0.3, armour: 4 }),
  mouse: P(1900, 2.0, 1.9, 60, 21, 60, 'boss', 1, l('Jumps, and the ground jumps with it. Then it eats something, and is better. Interrupt the meal.', 'Hopper, og bakken hopper med. Så spiser den litt og blir bedre. Forstyrr måltidet.'), { cc: 0.3 }),
  hawkmoth: P(1600, 2.6, 1.6, 30, 20, 60, 'boss', 1, l('Dives along a line, beats up dust, and puts out every light but yours for a while.', 'Stuper langs en linje, virvler opp støv og slukker alle lys unntatt ditt en stund.'), { cc: 0.3, armour: 1, alt: 2.2 }),
});
/** A fine specimen: larger, tougher, carries a chest. Heavy ones grow less. */
/** nobody walks faster than this, however late it is: a figure can always walk away (rushes, which are announced, are another matter) */ export const FASTEST = 5.2;
/** announced blows (lanes and circles) of ordinary pests at one figure: so many at a time, one more from `late` on, and at least `gap` seconds between two */ export const AIMS = { most: 3, late: 720, gap: 0.35 };
export const FINE = { hp: 9, heavyHp: 3.2, scale: 1.55, heavyScale: 1.25, dmg: 1.35, speed: 1.06, mass: 3, xp: 8, cc: 0.6 };
/** The golden thief. */ export const THIEF = { hp: 16, scale: 1.3, speed: 1.25, gold: 60 };
/** Whoever winds up for one of these has made up their mind: a straight line, so fast (units a second), for so long (seconds). Guests' screens (net/foes.ts) reckon with the same table. */
export const RUSHES = { hornet: [15.5, 0.75], stag: [12.5, 1] } as const satisfies Partial<Record<EnemyId, readonly [fast: number, secs: number]>>;
