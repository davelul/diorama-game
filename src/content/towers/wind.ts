import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went. few within far × the range; back: how far, bosses `bossBack`; down: flyers, seconds. Then for t seconds no more than `pace` of their speed, and flyers stay down for `stay` */
const wake: Wake = { name: l('The North Wind', 'Nordavinden'), desc: l('Every {n} seconds the door in the north is opened.', 'Hvert {n}. sekund går døra i nord opp.'), cost: 430, every: 18, power: 1.25, v: { few: 3, far: 2, dmg: 300, through: 5, back: 6, bossBack: 0.7, down: 3, t: 4, pace: 0.6, stay: 5 } };
export const tower: TowerDef = {
  id: 'wind', name: l('Wind Shrine', 'Vindhov'), role: l('Pushes back, brings wings down', 'Dytter tilbake, tar ned vinger'),
  desc: l('A gust now and then. It pushes them back along the road, and whatever flies has to walk for a while.', 'Et vindkast nå og da. Det dytter dem bakover på veien, og det som flyr, må gå en stund.'),
  air: true, ground: true, plot: 'std',
  levels: [{ cost: 80, range: 8, arc: 60, period: 4.2, dmg: 14, push: 2, stun: 1.4, ap: 2 }, { cost: 65, range: 8.5, arc: 64, period: 3.9, dmg: 24, push: 2.5, stun: 1.7, ap: 2 }, { cost: 100, range: 9, arc: 68, period: 3.6, dmg: 38, push: 3, stun: 2, ap: 2 }],
  // count: how far the whirlwind walks, radius: how wide it is to each side
  a: { cost: 175, range: 9.5, period: 3.6, dmg: 46, push: 2.8, stun: 2, ap: 2, count: 11, radius: 1.7, name: l('Whirlwind', 'Virvelvind'), desc: l('Lets a whirlwind go. It walks up the road and takes everybody it meets a little way back.', 'Slipper løs en virvelvind. Den går oppover veien og tar med seg alle den møter et stykke tilbake.') },
  b: { cost: 170, range: 10.5, arc: 360, period: 3.6, dmg: 38, push: 2.2, ap: 2, name: l('Downdraught', 'Fallvind'), desc: l('Nothing flies near it. They can walk like other people.', 'Ingenting flyr i nærheten. De får gå som folk flest.') },
  element: 'storm', tier: 2,
  wake: { a: wake, b: wake },
  ways: [{ name: l('At Your Back', 'Vind i ryggen'), desc: l('Wardens near it run faster, and are ready to dash again sooner.', 'Voktere i nærheten løper fortere og kan bykse igjen tidligere.'), v: { near: 8, run: 1.12, dash: 0.75 } },
    { name: l('Cold Front', 'Kaldfront'), desc: l('Whoever has been pushed walks more slowly for a while.', 'Den som er blitt dyttet, går saktere en stund.'), v: { pace: 0.78, t: 2 } }],
  sig: l('After the North Wind nobody runs for a while, and nobody flies.', 'Etter nordavinden er det ingen som løper på en stund, og ingen som flyr.'), regalia: l("Gold vanes, a long streamer in the owner's colour.", 'Vinger av gull, en lang vimpel i eierens farge.'),
};
