import type { AbilityDef, HeroDef, TalentDef } from './def';
import { same } from './def';
import { form, talent } from './dash12';
import { l } from '../text';

export const hero: HeroDef = {
  id: 'flint', name: l('Flint', 'Flint'), role: l('Fire spirit', 'Ildånd'), title: l('Known to the Fire Brigade', 'Kjent av brannvesenet'),
  desc: l('A spark that refused to go out. Is banned from two forests and one wedding.', 'En gnist som nektet å slukne. Er bannlyst fra to skoger og ett bryllup.'),
  bow: { name: l('Ember Bow', 'Globue'), desc: l('Arrows that set monsters alight. The fire builds up in three layers.', 'Piler som setter fyr på monstrene. Ilden bygger seg opp i tre lag.') },
  speed: 6.5, range: 9.5, dmg: 9.5, period: 0.56, arrow: 'firearrow', arrowSpeed: 27, crit: 0.05, critMul: 2, pierce: 0, bounce: 0, bounceMul: 0, ap: 1, burn: 6.4, burnT: 3, knock: 0,
  element: 'fire', melee: false, steady: true, air: true, echo: 'b',
  abilities: ['flareup', 'strike', 'wisp', 'bonfire'],
  unlock: { kind: 'stars', n: 7 },
  ratings: { power: 5, reach: 2, crowd: 4, control: 3, support: 1 },
};

export const abilities: readonly [AbilityDef, AbilityDef, AbilityDef, AbilityDef] = [
  { id: 'flareup', hero: 'flint', slot: 'a', name: l('Flare Up', 'Bluss opp'), element: 'fire', cd: [6.5, 6, 5.5, 4.5], n: { /* for each layer */ mul: [0.9, 1.1, 1.3, 1.6], /* of it to others within near; nobody takes that from more than most others in one cast */ share: same(0.5), near: same(1.5), most: same(2) },
    desc: l('Everything that burns near the spot goes off at once. The more fire in it, the louder.', 'Alt som brenner ved stedet, går av på én gang. Jo mer ild i det, jo høyere smell.'),
    forms: [
      form('passiton', l('Pass It On', 'Send videre'), l('Whoever goes off lights up to {n} others close by, two layers each.', 'Den som går av, tenner opptil {n} andre i nærheten, to lag hver.'), { n: 3, r: 2.5, layers: 2 }),
      form('whitehot', l('White Hot', 'Hvitglødende'), l('Those who survive keep their fire.', 'De som overlever, beholder ilden.'), { mul: 0.8 })] },
  { id: 'strike', hero: 'flint', slot: 'b', name: l('Strike', 'Fyr løs'), element: 'fire', cd: [8, 7, 6.5, 5.5], n: { mul: [1.7, 2.2, 2.5, 3.2], fireR: same(1.35), fireDur: same(4), fireMul: [0.72, 0.95, 1.1, 1.4] },
    desc: l('Runs through them with his head down and leaves a trail of fire.', 'Løper gjennom dem med hodet først og legger igjen et spor av ild.'),
    forms: [
      // two of them in one and a third rests: each comes back in two thirds of one (sim/cast.ts)
      form('twostrokes', l('Two in a Row', 'To på rad'), l('May be done twice before it has to rest.', 'Kan gjøres to ganger før den må hvile.'), { charges: 1, cd: 0.675 }),
      form('slowburn', l('Slow Burn', 'Ulmebrann'), l('The trail burns {dur%} longer, and monsters in it are {slow%} slower.', 'Sporet brenner {dur%} lenger, og monstre i det går {slow%} saktere.'), { dur: 0.6, slow: 0.3 })] },
  { id: 'wisp', hero: 'flint', slot: 'c', name: l("Will-o'-the-Wisp", 'Lyktemann'), element: 'fire', cd: [17, 16, 15, 13], n: { dur: [2.4, 2.8, 3.2, 4], mul: [1.2, 1.6, 1.9, 2.4], r: same(2.4), /* of its reach: whoever is on an errand */ errand: same(1.5) },
    desc: l('A small light with bad intentions. Monsters follow it instead of the road for {dur} seconds. Then it bursts.', 'Et lite lys med dårlige hensikter. Monstrene følger det i stedet for veien i {dur} sekunder. Så sprekker det.'),
    forms: [
      form('outforawalk', l('Out for a Walk', 'På tur'), l('The light wanders back along the road, and they wander after it.', 'Lyset vandrer tilbake langs veien, og de vandrer etter.'), { speed: 1.7 }),
      form('badcompany', l('Bad Company', 'Dårlig selskap'), l('Bursts {mul} times as hard, {r} steps wide.', 'Sprekker {mul} ganger så hardt, {r} skritt bredt.'), { mul: 2.3, r: 3.4, stun: 0.5 })] },
  { id: 'bonfire', hero: 'flint', slot: 'r', name: l('Bonfire', 'Bål'), element: 'fire', cd: same(65), n: { mul: [6.8, 9, 10.3, 13], burn: same(1.4), fireR: same(3.2), fireDur: same(5), fireMul: same(1.2) },
    desc: l('Everything around him catches fire at once. He says it was on purpose.', 'Alt rundt ham tar fyr på én gang. Han sier det var meningen.'),
    forms: [
      form('midsummer', l('Midsummer Night', 'Sankthans'), l('Monsters that caught fire burst when they fall within {t} seconds, and hurt everything {r} steps around.', 'Monstre som tok fyr, sprenges når de faller innen {t} sekunder, og skader alt innen {r} skritt.'), { t: 20, r: 3.4, mul: 26 }),
      form('beacon', l('Beacon', 'Vardebål'), l('Is lit where you point and stands for {dur} seconds. Towers within {r} steps hit {dmg%} harder meanwhile.', 'Tennes der du peker og står i {dur} sekunder. Tårn innen {r} skritt slår {dmg%} hardere så lenge.'), { dur: 10, r: 9, dmg: 0.4 })] },
];

/** Two at 4, 8, 16 and 20; the three at 12 are everybody's (dash12.ts). */
export const talents: readonly TalentDef[] = [
  talent('flint4a', 4, l('Kindling', 'Opptenning'), l('The first arrow into an unhurt monster gives two layers at once.', 'Den første pila i et uskadd monster gir to lag på én gang.'), { layers: 2 }),
  talent('flint4b', 4, l('Draught', 'Trekk'), l('What runs, burns better.', 'Det som løper, brenner bedre.'), { burn: 0.3, speed: 2.6 }),
  talent('flint8a', 8, l('Applause', 'Applaus'), l('For each one that goes off, Flare Up is ready a little sooner.', 'For hver som går av, er Bluss opp klar litt tidligere.'), { s: 0.3, most: 3 }),
  talent('flint8b', 8, l('Hot Feet', 'Varme føtter'), l("Running through somebody else's fire makes Strike ready again.", 'Løper han gjennom andres ild, er Fyr løs klar igjen.'), {}),
  talent('flint16a', 16, l('Family Friend', 'Venn av familien'), l('The light also calls everyone who is on an errand, from twice as far away.', 'Lyset lokker også alle som er ute i et ærend, fra dobbelt så langt unna.'), { r: 2 }),
  talent('flint16b', 16, l('Good Manners', 'God folkeskikk'), l('The light thanks for the company: {n} coin for each that stood round it.', 'Lyset takker for selskapet: {n} mynt for hver som sto rundt det.'), { n: 1, most: 10 }),
  talent('flint20a', 20, l('It Was on Purpose', 'Det var meningen'), l('All his other fires on the island flare up at the same moment.', 'Alle de andre bålene hans på øya blusser opp i samme øyeblikk.'), { mul: 3, r: 2 }),
  talent('flint20b', 20, l('Embers', 'Glør'), l('Afterwards he attacks faster for as long as the fire burns.', 'Etterpå angriper han raskere så lenge bålet brenner.'), { rate: 0.4 }),
];
