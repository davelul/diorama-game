import type { AbilityDef, HeroDef, TalentDef } from './def';
import { same } from './def';
import { form, talent } from './dash12';
import { l } from '../text';

export const hero: HeroDef = {
  id: 'rune', name: l('Rune', 'Rune'), role: l('Ink mage', 'Blekkmagiker'), title: l('Author', 'Forfatteren'),
  desc: l('Was thrown out of three libraries, by the books.', 'Er kastet ut av tre biblioteker. Det var bøkene som gjorde det.'),
  bow: { name: l('Ink Staff', 'Blekkstaven'), desc: l('Drops of ink that find their own way and do not mind armour. When an inked monster falls, the ink splashes onto its neighbours.', 'Blekkdråper som finner veien selv og ikke bryr seg om panser. Når et monster med blekk på seg faller, spruter blekket på naboene.') },
  speed: 5.7, range: 9, dmg: 14.8, period: 1.05, arrow: 'ink', arrowSpeed: 16, crit: 0.05, critMul: 2, pierce: 0, bounce: 0, bounceMul: 0, ap: 99, burn: 0, burnT: 0, knock: 0, splash: 0.6, splashR: 1.6,
  element: '', melee: false, steady: true, air: true, echo: 'b',
  abilities: ['inkline', 'fullstop', 'strikeout', 'chapter'],
  unlock: { kind: 'start' },
  ratings: { power: 3, reach: 3, crowd: 5, control: 5, support: 2 },
};

export const abilities: readonly [AbilityDef, AbilityDef, AbilityDef, AbilityDef] = [
  { id: 'inkline', hero: 'rune', slot: 'a', name: l('Draw the Line', 'Sett strek'), element: '', cd: [9.5, 9, 8.5, 7.5], n: { dur: [1.6, 2, 2.4, 3], /* on touching it */ mul: [0.8, 1, 1.2, 1.6], /* whoever walks over it at all, at this pace */ boss: same(0.5), /* seconds lines may stop one monster, and in how many */ most: same(3), within: same(8) },
    desc: l('A line across the road. Nobody on foot gets past it for {dur} seconds.', 'En strek over veien. Ingen til fots kommer forbi den på {dur} sekunder.'),
    forms: [
      form('doubleline', l('Double Line', 'Dobbel strek'), l('A second line {gap} steps behind the first. Those in between are neither here nor there.', 'Én strek til, {gap} skritt bak den første. De som havner imellom, kommer verken fram eller tilbake.'), { gap: 3.2, delay: 0.5, slow: 0.6 }),
      form('wetink', l('Wet Ink', 'Vått blekk'), l('When the time is up, the line bursts.', 'Når tida er ute, sprekker streken.'), { mul: 2.2, r: 1.8, back: 0.8 })] },
  { id: 'fullstop', hero: 'rune', slot: 'b', name: l('Full Stop', 'Punktum'), element: 'near', cd: [12, 11, 10.5, 9.5], n: { r: [3.2, 3.6, 3.8, 4.2], dur: same(2.2), pull: same(4.5), slow: same(0.3), endR: same(2.8), mul: [2.2, 3, 3.5, 4.4] },
    desc: l('A blot that draws everything around it to its middle for {dur} seconds. Then it closes.', 'En flekk som trekker alt rundt seg inn mot midten i {dur} sekunder. Så lukker den seg.'),
    forms: [
      form('ellipsis', l('Ellipsis', 'Tre prikker'), l('{n} smaller ones in a row along the road, half a second apart.', '{n} mindre etter hverandre langs veien, med et halvt sekund imellom.'), { n: 3, gap: 4, delay: 0.5, mul: 0.8, r: 0.85 }),
      form('exclamation', l('Exclamation Mark', 'Utropstegn'), l('Closes with {dmg%} more damage, and stuns for {stun} seconds.', 'Lukker seg med {dmg%} mer skade og lammer i {stun} sekunder.'), { dmg: 0.4, stun: 0.9 })] },
  { id: 'strikeout', hero: 'rune', slot: 'c', name: l('Strike That', 'Stryk det'), element: '', cd: [17, 16, 15, 13], n: { t: [2, 2.5, 3, 3.6], mul: same(0.8), boss: same(0.25) },
    desc: l('Strikes out the last {t} seconds for everybody in the ring. They have to walk that stretch again.', 'Stryker de siste {t} sekundene for alle i ringen. De må gå stykket en gang til.'),
    forms: [
      form('pageone', l('Page One', 'Side én'), l('The strongest one in the ring has to start again from its gate. Not bosses.', 'Den sterkeste i ringen må begynne på nytt fra porten sin. Gjelder ikke sjefer.'), { cost: 9, more: 4 }),
      form('onceagain', l('And Again', 'Og en gang til'), l('The same monsters are struck out once more {delay} seconds later, half as far.', 'De samme monstrene strykes en gang til {delay} sekunder senere, halvparten så langt.'), { delay: 2, far: 0.5 })] },
  { id: 'chapter', hero: 'rune', slot: 'r', name: l('The Last Chapter', 'Siste kapittel'), element: '', cd: same(72), n: { n: same(9), gap: same(0.3), warn: same(0.7), r: same(2.4), mul: [2.7, 3.6, 4.1, 5.2] },
    desc: l('Writes {n} signs on the sky. They come down one after another, where the monsters stand thickest.', 'Skriver {n} tegn på himmelen. De kommer ned ett etter ett, der monstrene står tettest.'),
    forms: [
      form('epilogue', l('Epilogue', 'Etterord'), l('Every sign leaves a pool of ink for {dur} seconds. Monsters in it are {slow%} slower.', 'Hvert tegn etterlater en blekkdam i {dur} sekunder. Monstre i den går {slow%} saktere.'), { dur: 6, slow: 0.35, mul: 0.5 }),
      form('errata', l('Misprints', 'Trykkfeil'), l('Signs hit {dmg%} harder, and one that fells something is written once more, up to {n} times.', 'Tegnene slår {dmg%} hardere, og et som feller noe, skrives én gang til, opptil {n} ganger.'), { n: 8, dmg: 0.35 })] },
];

/** Two at 4, 8, 16 and 20; the three at 12 are everybody's (dash12.ts). bCd: × the rest of slot b (sim/cast.ts, giftsOf). */
export const talents: readonly TalentDef[] = [
  talent('rune4a', 4, l('Blot', 'Klatt'), l('Every fifth drop is a big one and bursts twice as wide.', 'Hver femte dråpe er stor og sprekker dobbelt så bredt.'), { every: 5, r: 1.9, splash: 1 }),
  talent('rune4b', 4, l('Margin Notes', 'Margnotater'), l('Towers hit inked monsters a little harder.', 'Tårn treffer monstre med blekk på seg litt hardere.'), { k: 0.07 }),
  talent('rune8a', 8, l('Bold', 'Fet skrift'), l('The line goes up into the sky as well. Flyers that cross it lose half their speed for {dur} seconds.', 'Streken går til værs også. Flygende som krysser den, mister halve farten i {dur} sekunder.'), { dur: 2, slow: 0.5 }),
  talent('rune8b', 8, l('Comma', 'Komma'), l('Full Stop is smaller, but ready a quarter sooner.', 'Punktum er mindre, men klart en firedel tidligere.'), { bCd: 0.75, r: 0.85 }),
  talent('rune16a', 16, l('For Good', 'For godt'), l('What is struck out loses its shield, and cannot be healed for a while.', 'Det som blir strøket, mister skjoldet sitt og kan ikke leges på en stund.'), { dur: 6 }),
  talent('rune16b', 16, l('Second Thoughts', 'Nærmere ettertanke'), l('Wardens inside the ring get some of their waiting time back too.', 'Voktere i ringen får også igjen litt av ventetida si.'), { share: 0.25 }),
  talent('rune20a', 20, l('Footnote', 'Fotnote'), l('The last sign falls on the strongest monster on the whole island, three times as hard.', 'Det siste tegnet faller på det sterkeste monsteret på hele øya, tre ganger så hardt.'), { mul: 3 }),
  talent('rune20b', 20, l('Dedication', 'Dedikasjon'), l('Towers near a sign come loose, and nothing can jam them for {dur} seconds.', 'Tårn i nærheten av et tegn løsner, og ingenting kan sette dem fast på {dur} sekunder.'), { r: 3, dur: 15 }),
];

/** Rune's ink: how sharply it turns (rad/s) and how far it looks for another; an inked monster that falls within `stay` seconds splashes `mul` onto those within spillR, and each splash is weaker than the last */
export const INK = { turn: 11, look: 7, stay: 6, mul: 0.5, spillR: 2.2, fade: 0.7 } as const;
