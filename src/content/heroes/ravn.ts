import type { AbilityDef, HeroDef, TalentDef } from './def';
import { same } from './def';
import { form, talent } from './dash12';
import { l } from '../text';

export const hero: HeroDef = {
  id: 'ravn', name: l('Ravn', 'Ravn'), role: l('Shadow', 'Skygge'), title: l('Nobody', 'Ingen'),
  desc: l('Nobody has seen him arrive. The sky guard has a file on him. It is empty, and it used to be thicker.', 'Ingen har sett ham komme. Himmelvakta har en mappe på ham. Den er tom, og den var tykkere før.'),
  bow: { name: l('Raven Knives', 'Ravnekniver'), desc: l('Three at a time, short reach. From behind they count for half as much again.', 'Tre om gangen, kort rekkevidde. Bakfra teller de halvannen gang.') },
  speed: 6.7, range: 7, dmg: 4.2, period: 0.54, arrow: 'knife', arrowSpeed: 28, crit: 0.1, critMul: 2.2, pierce: 0, bounce: 0, bounceMul: 0, ap: 2, burn: 0, burnT: 0, knock: 0,
  element: '', melee: false, steady: false, air: true, behind: 1.5, dash: { dist: 5.4, over: true }, echo: 'c',
  abilities: ['shadowstep', 'tradeplaces', 'blackout', 'fourofhim'],
  unlock: { kind: 'unhurt', n: 1, stars: 20 },
  ratings: { power: 5, reach: 2, crowd: 2, control: 4, support: 1 },
};

/** B here is one throw: all three knives. */
export const abilities: readonly [AbilityDef, AbilityDef, AbilityDef, AbilityDef] = [
  { id: 'shadowstep', hero: 'ravn', slot: 'a', name: l('Shadow Step', 'Skyggesteg'), element: '', cd: [8.5, 8, 7.5, 6.5], n: { /* the copy: how long it stays, its share of his throw, and how far it sees */ dur: [3, 3.5, 4, 5], copy: [0.4, 0.45, 0.5, 0.62], reach: same(7), /* the first throw, from behind whatever way they look */ first: same(1.5), /* from a tower this near it borrows the element */ tower: same(3) },
    desc: l('Steps through the dark and leaves a copy that keeps throwing. Press again to be back there. The first throw afterwards always comes from behind.', 'Går gjennom mørket og setter igjen en kopi som kaster videre. Trykk igjen for å være tilbake der. Det første kastet etterpå kommer alltid bakfra.'),
    forms: [
      form('rightthrough', l('Right Through', 'Tvers gjennom'), l('Whoever stands between there and here is cut on the way.', 'De som står mellom der og her, får et kutt på veien.'), { mul: 2.2 }),
      form('twoofhim', l('Two of Him', 'To av ham'), l('May be done twice before it has to rest, and every copy stays.', 'Kan gjøres to ganger før den må hvile, og hver kopi blir stående.'), { charges: 1, most: 3 })] },
  { id: 'tradeplaces', hero: 'ravn', slot: 'b', name: l('Trade Places', 'Bytt plass'), element: '', cd: [15, 14, 13, 11], n: { back: [9, 11, 12, 15], mul: [1, 1.3, 1.5, 2], /* and the nearest of those who stand beside it */ more: [0, 1, 2, 3], near: same(1.8), boss: same(3) },
    desc: l('He and the monster change places. Stand far out on the road, and it gets a long way to walk.', 'Han og monsteret bytter plass. Stå langt ute på veien, så får det langt å gå.'),
    forms: [
      form('fairtrade', l('Fair Trade', 'Rettferdig bytte'), l('Takes everybody within {r} steps, up to {n}, but only {mul%} as far.', 'Tar med alle innen {r} skritt, opptil {n}, men bare {mul%} så langt.'), { r: 2.6, n: 7, mul: 0.6 }),
      form('whichway', l('Which Way Was It', 'Hvilken vei var det'), l('They arrive confused, and begin by walking the wrong way for {dur} seconds.', 'De kommer fram forvirret og begynner med å gå feil vei i {dur} sekunder.'), { dur: 1.6 })] },
  { id: 'blackout', hero: 'ravn', slot: 'c', name: l('Blackout', 'Mørklegg'), element: '', cd: [18, 17, 16, 14], n: { dur: [4, 4.5, 5, 6.5], k: [0.12, 0.16, 0.19, 0.25], /* the same, for the text */ pct: [12, 16, 19, 25], slow: same(0.7) }, lasts: 'dur',
    desc: l('A piece of night for {dur} seconds. Those inside can neither throw, heal, steal nor hide behind a shield, and everybody hits them {pct} % harder.', 'Et stykke natt i {dur} sekunder. De som er der inne, kan verken kaste, lege, stjele eller gjemme seg bak skjold, og alle treffer dem {pct} % hardere.'),
    forms: [
      form('newmoon', l('New Moon', 'Nymåne'), l('{r%} wider, and nothing that flies finds its way out before it is over.', '{r%} bredere, og det som flyr, finner ikke ut før det er over.'), { r: 0.3 }),
      form('lightfingers', l('Light Fingers', 'Lange fingre'), l('Monsters that fall in the dark pay {k%} more.', 'Monstre som faller i mørket, betaler {k%} mer.'), { k: 0.5, most: 30 })] },
  { id: 'fourofhim', hero: 'ravn', slot: 'r', name: l('Four of Him', 'Fire av ham'), element: '', cd: same(72), n: { dur: [6, 7.5, 8.5, 10.5], mul: [0.5, 0.6, 0.66, 0.8], copies: same(3), r: same(2.2) },
    desc: l('For {dur} seconds there are four of him. Each of them claims to be the real one.', 'I {dur} sekunder er det fire av ham. Alle sier de er den ekte.'),
    forms: [
      form('longnight', l('Long Night', 'Lang natt'), l('Every monster one of the four fells makes it last {s} seconds longer, at most {max}.', 'Hvert monster en av de fire feller, gjør at det varer {s} sekunder lenger, høyst {max}.'), { s: 0.4, max: 6 }),
      form('outonwings', l('Out on Wings', 'Ut på vinger'), l('At the end the copies burst into ravens, {n} in all, and each finds somebody.', 'Til slutt sprekker kopiene og blir til ravner, {n} i alt, og hver av dem finner noen.'), { n: 12, mul: 1.5, far: 12 })] },
];

/** Two at 4, 8, 16 and 20; the three at 12 are everybody's (dash12.ts). */
export const talents: readonly TalentDef[] = [
  talent('ravn4a', 4, l('Full Hand', 'Full hånd'), l('Every third throw is five knives.', 'Hvert tredje kast er fem kniver.'), { every: 3, n: 5 }),
  talent('ravn4b', 4, l('Only Backs', 'Bare rygger'), l('From behind they count for three quarters more, from the front a little less.', 'Bakfra teller de tre firedeler mer, forfra litt mindre.'), { behind: 1.75, front: 0.9 }),
  talent('ravn8a', 8, l('Back So Soon', 'Alt tilbake'), l('When he returns to the copy, everybody round it gets a cut.', 'Når han vender tilbake til kopien, får alle rundt den et kutt.'), { mul: 1.6, r: 2 }),
  talent('ravn8b', 8, l('Patient Copy', 'Tålmodig kopi'), l('The copy stays twice as long if he does not go back.', 'Kopien blir dobbelt så lenge hvis han ikke går tilbake.'), { mul: 2 }),
  talent('ravn16a', 16, l('Pickpocket', 'Lommetyv'), l('Everyone who changes places pays {n} coins on the way.', 'Alle som bytter plass, betaler {n} mynter underveis.'), { n: 2 }),
  talent('ravn16b', 16, l('Lies in Wait', 'Ligger på lur'), l('The dark does not begin to fade until somebody has walked into it.', 'Mørket begynner ikke å blekne før noen har gått inn i det.'), { dur: 15, n: 2 }),
  talent('ravn20a', 20, l('Solid Shadows', 'Solide skygger'), l('The copies stop monsters on foot, as guards would.', 'Kopiene stanser monstre til fots, slik vakter ville gjort.'), { hp: 180 }),
  talent('ravn20b', 20, l('One Too Many', 'Én for mye'), l('Five of him, and he cannot quite explain it.', 'Det er fem av ham, og han kan ikke helt forklare det.'), { n: 1, mul: 0.85 }),
];

/** A throw: so many knives, so far apart. And what counts as from behind: the knife flies within this angle of the way the monster walks. */
export const KNIVES = { n: 3, fan: 0.11, behind: (75 / 180) * Math.PI } as const;
