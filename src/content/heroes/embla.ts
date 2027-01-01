import type { AbilityDef, HeroDef, TalentDef } from './def';
import { same } from './def';
import { form, talent } from './dash12';
import { l } from '../text';

export const hero: HeroDef = {
  id: 'embla', name: l('Embla', 'Embla'), role: l('Dragon tamer', 'Dragetemmer'), title: l("Somebody's Mother", 'Moren til noen'),
  desc: l('Found an egg and was told to put it back. This is going rather well, all things considered.', 'Fant et egg og fikk beskjed om å legge det tilbake. Det går egentlig ganske bra.'),
  bow: { name: l('Glo', 'Glo'), desc: l('The little dragon flies to where you point and bites what it finds, in the air and on the ground.', 'Den lille dragen flyr dit du peker og biter det den finner, i lufta og på bakken.') },
  speed: 5.9, range: 8.5, dmg: 12, period: 0.5, arrow: 'spark', arrowSpeed: 20, crit: 0.05, critMul: 2, pierce: 0, bounce: 0, bounceMul: 0, ap: 1, burn: 3, burnT: 2, knock: 0, splash: 0.4, splashR: 1.1,
  element: 'fire', melee: false, steady: false, air: true, echo: 'b',
  abilities: ['fetch', 'breath', 'swallow', 'ride'],
  unlock: { kind: 'dust', n: 350 },
  ratings: { power: 4, reach: 4, crowd: 3, control: 4, support: 2 },
};

export const abilities: readonly [AbilityDef, AbilityDef, AbilityDef, AbilityDef] = [
  { id: 'fetch', hero: 'embla', slot: 'a', name: l('Fetch', 'Hent'), element: '', cd: [9.5, 9, 8.5, 7.5], n: { bite: [1.2, 1.5, 1.8, 2.3], back: [7, 8.5, 10, 12], drop: [1, 1.3, 1.5, 2], dropR: same(1.5), /* in the claws: for the shortest way and for the longest */ air: same(0.5), most: same(0.9), /* how far the big ones come along, and what a boss gets instead */ heavy: same(0.45), elite: same(0.6), boss: same(2), bossK: same(0.6), bossT: same(2) },
    desc: l('Glo grabs one of them, flies {back} steps back along the road, and lets go. The big ones only get bitten.', 'Glo griper én av dem, flyr {back} skritt tilbake langs veien og slipper. De største blir bare bitt.'),
    forms: [
      form('bothclaws', l('Both Claws', 'Begge klør'), l('Takes two at a time.', 'Tar to om gangen.'), { n: 2, near: 2.5 }),
      form('fromhighup', l('From High Up', 'Høyt oppefra'), l('Is dropped from so high that it hurts everyone below: {mul} times as hard, {r} steps wide.', 'Slippes fra så høyt at alle under får kjenne det: {mul} ganger så hardt, {r} skritt bredt.'), { mul: 3.2, r: 2.6, stun: 0.7, back: 0.75 })] },
  { id: 'breath', hero: 'embla', slot: 'b', name: l('Long Breath', 'Langt pust'), element: '', cd: [11, 10, 9.5, 8.5], n: { mul: [2, 2.6, 3, 3.9], /* from one side to the other */ sweep: same(0.8), /* of burning, if it is fire */ layers: same(2) },
    desc: l('One long breath over the ground, from one side to the other.', 'Ett langt pust over bakken, fra den ene siden til den andre.'),
    forms: [
      form('scorched', l('Scorched Ground', 'Svidd jord'), l('The ground keeps it for {dur} seconds: burns, freezes, crackles or grows.', 'Bakken holder på det i {dur} sekunder: brenner, fryser, gnistrer eller gror.'), { dur: 4, r: 1.7, fire: 0.6, frost: 0.55, storm: 0.5, wild: 0.6 }),
      form('headwind', l('Headwind', 'Motvind'), l('Blows them back {d} steps, flyers twice as far.', 'Blåser dem {d} skritt bakover, flygende dobbelt så langt.'), { d: 2.2, air: 4.4, boss: 0.5 })] },
  { id: 'swallow', hero: 'embla', slot: 'c', name: l('Swallow', 'Svelg'), element: '', cd: [20, 20, 19.5, 19], n: { dur: [9, 11, 12.5, 14], /* more on everything Glo does */ more: [0.18, 0.24, 0.28, 0.36], /* to whoever wore it */ bite: [1.5, 2, 2.3, 3] }, lasts: 'dur',
    desc: l('Glo swallows the fire, frost, lightning or seeds nearest the spot, and breathes the same for {dur} seconds.', 'Glo svelger ilden, frosten, lynet eller frøene nærmest stedet og puster ut det samme i {dur} sekunder.'),
    forms: [
      form('twoflavours', l('Two Flavours', 'To smaker'), l('Keeps its fire as well, and uses them by turns.', 'Beholder ilden også og bruker dem annenhver gang.'), {}),
      form('pardon', l('Pardon', 'Unnskyld'), l('The swallowing ends in a loud burp: {mul} times a bite, {r} steps wide, at the spot.', 'Svelgingen ender med et høyt rap: {mul} ganger et bitt, {r} skritt bredt, på stedet.'), { mul: 3.4, r: 3 })] },
  { id: 'ride', hero: 'embla', slot: 'r', name: l('Off the Ground', 'Til værs'), element: '', cd: same(70), n: { dur: [7, 8, 9, 11], mul: [0.45, 0.6, 0.7, 0.9], tick: same(0.25), /* the breath: how long, half its angle, armour ignored */ len: same(5.5), ang: same(0.5), ap: same(4), /* coins come up from so far away */ coins: same(4.5), /* landing early: charge back for every two seconds left, and at most */ back: same(0.2), most: same(0.4) },
    desc: l('Glo is suddenly very large. She rides over hedges, towers and rivers for {dur} seconds, and the breath never stops.', 'Glo er plutselig svær. Hun rir over hekker, tårn og elver i {dur} sekunder, og pusten tar aldri slutt.'),
    forms: [
      form('wingbeats', l('Wingbeats', 'Vingeslag'), l('Taking off and landing sweeps everybody away.', 'Å lette og å lande feier alle unna.'), { r: 5, mul: 3, d: 3, air: 5 }),
      form('motheriswatching', l('Mother Is Watching', 'Mor følger med'), l('At the end a very large shadow passes over, and breathes once.', 'Til slutt glir en svær skygge forbi og puster én gang.'), { len: 24, width: 2.5, mul: 9 })] },
];

/** Two at 4, 8, 16 and 20; the three at 12 are everybody's (dash12.ts). */
export const talents: readonly TalentDef[] = [
  talent('embla4a', 4, l('Long Leash', 'Langt bånd'), l('Glo flies further out, and bites a little lighter.', 'Glo flyr lenger ut og biter litt lettere.'), { range: 12, mul: 0.9 }),
  talent('embla4b', 4, l('Stay', 'Bli'), l('Glo stays where you last pointed until you call.', 'Glo blir der du pekte sist, til du roper.'), { dur: 6 }),
  talent('embla8a', 8, l('Not There, There', 'Ikke der, der'), l('Press again while Glo carries, and it is dropped where you point.', 'Trykk igjen mens Glo bærer, så slippes den der du peker.'), { road: 3, far: 12 }),
  talent('embla8b', 8, l('Snack', 'Matbit'), l('If the prey has a mark, Glo swallows it on the way.', 'Har byttet et merke, svelger Glo det på veien.'), { dur: 6 }),
  talent('embla16a', 16, l('Deep Lungs', 'Dype lunger'), l('The breath goes on longer and sweeps back again, half as hard.', 'Pusten varer lenger og feier tilbake igjen, halvparten så hardt.'), { mul: 0.5 }),
  talent('embla16b', 16, l('Good Appetite', 'God appetitt'), l('Every reaction Glo starts makes the taste last longer.', 'Hver reaksjon Glo setter i gang, gjør at smaken varer lenger.'), { s: 0.5, most: 4 }),
  talent('embla20a', 20, l('Passengers', 'Passasjerer'), l('Wardens close by at take-off are quicker on their feet and hands as long as it lasts.', 'Voktere i nærheten når de letter, er raskere til beins og på hendene så lenge det varer.'), { r: 5, speed: 0.25, rate: 0.2 }),
  talent('embla20b', 20, l('Window Seat', 'Vindusplass'), l('Glo finds the coins by itself: everything that falls under them is picked up twice.', 'Glo finner myntene selv: Alt som faller under dem, telles dobbelt.'), { more: 1, most: 25 }),
];

/**
 * Glo by itself: how fast it flies, how near a monster has to be to be bitten, and what each taste leaves on whoever it touches. Fire burns (so hard, so long; cards of hers add to it), frost slows, storm goes on to one more for a part of it, wild keeps the wound open: nothing heals it for so long. `gulp`: seconds it has its mouth full after a Swallow.
 */
export const GLO = { speed: 13, bite: 2.6, gulp: 0.6, burn: 3, burnT: 2, frost: 0.8, frostT: 1.2, storm: 0.4, stormR: 3, wild: 2 } as const;
