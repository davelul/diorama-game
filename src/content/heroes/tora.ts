import type { AbilityDef, HeroDef, TalentDef } from './def';
import { same } from './def';
import { form, talent } from './dash12';
import { l } from '../text';

export const hero: HeroDef = {
  id: 'tora', name: l('Tora', 'Tora'), role: l('Thunder smith', 'Tordensmed'), title: l('Master Smith', 'Mestersmed'),
  desc: l('Shod the horses of the sky guard until one of them was struck by lightning. So was she. It suited her.', 'Skodde hestene til himmelvakta til det slo lyn ned i en av dem. Det slo ned i henne også. Hun hadde godt av det.'),
  bow: { name: l('The Sledge', 'Slegga'), desc: l('Goes out, comes back, and hits both ways. The next throw has to wait until she has caught it.', 'Går ut, kommer tilbake og treffer begge veier. Neste kast må vente til hun har fanget den.') },
  speed: 5.6, range: 9, dmg: 9.5, period: 0.7, arrow: 'hammer', arrowSpeed: 20, crit: 0.05, critMul: 2, pierce: 5, bounce: 0, bounceMul: 0, ap: 3, burn: 0, burnT: 0, knock: 0.3,
  element: 'storm', melee: false, steady: true, air: true, home: 24, echo: 'c',
  abilities: ['calledhome', 'temper', 'rod', 'greathammer'],
  unlock: { kind: 'stars', n: 4 },
  ratings: { power: 4, reach: 3, crowd: 4, control: 2, support: 5 },
};

export const abilities: readonly [AbilityDef, AbilityDef, AbilityDef, AbilityDef] = [
  { id: 'calledhome', hero: 'tora', slot: 'a', name: l('Called Home', 'Kalt hjem'), element: 'storm', cd: [9, 8.5, 8, 7], n: { land: [1.1, 1.4, 1.6, 2.1], stun: same(0.4), stay: same(3.5), home: [2.4, 3, 3.5, 4.5], /* for each unit it has to go, and no further than that counts */ each: same(0.06), most: same(12) },
    desc: l('Plants the hammer in the ground. Press again, and it comes home through everything in between.', 'Setter hammeren i bakken. Trykk igjen, så kommer den hjem gjennom alt som er imellom.'),
    forms: [
      form('thelongway', l('Calls on the Way', 'Småvisitter'), l('On the way home it drops by up to {n} others.', 'På vei hjem stikker den innom opptil {n} andre.'), { n: 3, r: 5, mul: 0.7 }),
      form('livewire', l('Live Wire', 'Strømførende'), l('As long as the hammer is out, lightning runs between it and her. Whoever crosses is struck and slowed.', 'Så lenge hammeren er ute, går det strøm mellom den og henne. Den som krysser, får støt og går saktere.'), { mul: 0.55, beat: 0.3, slow: 0.7, w: 0.8 })] },
  { id: 'temper', hero: 'tora', slot: 'b', name: l('Temper', 'Smi'), element: 'storm', cd: [14, 13, 12, 10.5], n: { shots: [6, 8, 9, 12], dur: [6, 6, 6.5, 7.5], mul: same(2) }, lasts: 'dur',
    desc: l('A few good blows on a tower. It comes loose, and its next {shots} shots hit twice as hard and jump on as lightning.', 'Noen gode slag på et tårn. Det løsner, og de neste {shots} skuddene treffer dobbelt så hardt og hopper videre som lyn.'),
    forms: [
      form('overload', l('Overload', 'Overlading'), l('When the blows are used up, the tower lets go of everything: {n} bolts of lightning.', 'Når slagene er brukt opp, slipper tårnet alt på én gang: {n} lyn.'), { n: 5, r: 9, mul: 2.4 }),
      form('twoontheanvil', l('Two on the Anvil', 'To på ambolten'), l('The nearest other tower gets the same.', 'Det nærmeste tårnet ved siden av får det samme.'), { r: 7 })] },
  { id: 'rod', hero: 'tora', slot: 'c', name: l('Lightning Rod', 'Lynavleder'), element: 'storm', cd: [18, 17, 16, 14], n: { dur: [7, 8, 9, 10], beat: same(0.9), mul: [1, 1.3, 1.5, 1.9], /* from how far it draws whoever is after a tower, and what a sting takes off it */ draw: same(9), sting: same(2) }, lasts: 'dur',
    desc: l('Lightning strikes around the rod for {dur} seconds, flyers first. Those who came to wreck a tower go for the rod instead.', 'Lynet slår ned rundt staven i {dur} sekunder, flygende først. De som er ute etter et tårn, går løs på staven i stedet.'),
    forms: [
      form('weathervane', l('Weather Vane', 'Værhane'), l('Every time two elements meet near the rod, lightning strikes once more.', 'Hver gang to elementer møtes i nærheten av staven, slår lynet ned en gang til.'), { mul: 1.6, gap: 0.4 }),
      form('betweentwo', l('Between Two', 'Mellom to'), l('Puts up two rods with lightning between them.', 'Setter opp to staver med lyn imellom.'), { d: 6, mul: 0.6, beat: 0.3, slow: 0.6 })] },
  { id: 'greathammer', hero: 'tora', slot: 'r', name: l('The Great Hammer', 'Storhammeren'), element: 'storm', cd: same(72), n: { mul: [7, 9.5, 11, 14], stun: same(1.2), down: [3, 4, 4.5, 6], air: [2, 2.6, 3, 4], boss: same(2) },
    desc: l('The great hammer falls where you point. The ground jumps, and everything that flies nearby has to walk.', 'Storhammeren faller der du peker. Bakken hopper, og alt som flyr i nærheten, må gå.'),
    forms: [
      form('aftershocks', l('Aftershocks', 'Etterskjelv'), l('The ground jumps {n} more times.', 'Bakken hopper {n} ganger til.'), { n: 3, gap: 0.8, r: 5, mul: 2.4, stun: 0.3 }),
      form('thunderhead', l('Thunderhead', 'Tordensky'), l('A cloud stays behind for {dur} seconds and strikes wherever somebody is.', 'En sky blir hengende i {dur} sekunder og slår ned der det er noen.'), { dur: 8, r: 8, beat: 0.4, mul: 1.3 })] },
];

/** Two at 4, 8, 16 and 20; the three at 12 are everybody's (dash12.ts). */
export const talents: readonly TalentDef[] = [
  talent('tora4a', 4, l('Halfway', 'På halvveien'), l('If she walks toward the hammer and catches it early, the next throw is harder.', 'Går hun hammeren i møte, blir neste kast hardere.'), { dmg: 0.3, ang: 40 }),
  talent('tora4b', 4, l('Longer Shaft', 'Lengre skaft'), l('Throws further, but it takes longer to come home.', 'Kaster lenger, men den bruker lengre tid hjem.'), { range: 11, home: 20 }),
  talent('tora8a', 8, l('Patience', 'Tålmodighet'), l('The hammer stays in the ground until she calls it.', 'Hammeren blir i bakken til hun roper på den.'), { stay: 12, each: 0.03, most: 0.3 }),
  talent('tora8b', 8, l('Earthed', 'Jordet'), l('Flyers close to its way home are pulled down.', 'Flygende tett ved veien hjem blir dratt ned.'), { r: 2.5, dur: 1.5 }),
  talent('tora16a', 16, l('Good Steel', 'Godt stål'), l('A tower she has tempered keeps the lightning until the wave is over.', 'Et tårn hun har smidd, beholder lynet til bølgen er over.'), {}),
  talent('tora16b', 16, l('Draws It In', 'Trekker det til seg'), l('The rod also catches what is thrown at towers nearby.', 'Staven fanger også det som blir kastet på tårn i nærheten.'), { r: 6, s: 1 }),
  talent('tora20a', 20, l('Heard on the Next Island', 'Hørt på naboøya'), l('Every flyer there is comes down, but for a shorter time.', 'Alt som flyr på hele øya, kommer ned, men i kortere tid.'), { mul: 0.6 }),
  talent('tora20b', 20, l('Anvil', 'Ambolt'), l('Towers within the inner ring are tempered by it.', 'Tårn i den indre ringen blir smidd av det.'), { rank: 2 }),
];
