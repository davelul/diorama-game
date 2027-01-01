import type { AbilityDef, HeroDef, TalentDef } from './def';
import { same } from './def';
import { l } from '../text';

export const hero: HeroDef = {
  id: 'rune', name: l('Rune', 'Rune'), role: l('Ink mage', 'Blekkmagiker'), title: l('Author', 'Forfatteren'),
  desc: l('Writes down what is about to happen. It usually does.', 'Skriver ned det som skal til å skje. Det pleier det å gjøre.'),
  bow: { name: l('Quill Staff', 'Fjærstaven'), desc: l('Drops of ink that find their own way, burst, and do not mind armour. When an inked pest falls, the ink splashes onto its neighbours.', 'Blekkdråper som finner veien selv, sprekker og ikke bryr seg om panser. Når et skadedyr med blekk på seg faller, spruter blekket på naboene.') },
  speed: 5.7, range: 9, dmg: 14.8, period: 1.05, arrow: 'ink', arrowSpeed: 16, crit: 0.05, critMul: 2, pierce: 0, bounce: 0, bounceMul: 0, ap: 99, burn: 0, burnT: 0, knock: 0, splash: 0.6, splashR: 1.6,
  element: '', melee: false, steady: true, air: true, echo: 'b',
  abilities: ['inkline', 'fullstop', 'strikeout', 'chapter'],
  unlock: { kind: 'start' },
  ratings: { power: 3, reach: 3, crowd: 5, control: 4, support: 2 },
};

export const abilities: readonly [AbilityDef, AbilityDef, AbilityDef, AbilityDef] = [
  { id: 'inkline', hero: 'rune', slot: 'a', name: l('Draw the Line', 'Sett strek'), element: '', cd: [9.5, 9, 8.5, 7.5], n: {},
    desc: l('', ''),
    forms: [{ id: 'doubleline', name: l('Double Line', 'Dobbel strek'), desc: l('', ''), v: {} }, { id: 'wetink', name: l('Wet Ink', 'Vått blekk'), desc: l('', ''), v: {} }] },
  { id: 'fullstop', hero: 'rune', slot: 'b', name: l('Full Stop', 'Punktum'), element: 'near', cd: same(11), n: { r: same(3.6), dur: same(2.2), pull: same(4.5), slow: same(0.3), endR: same(2.8), mul: same(3) },
    desc: l('A blot that draws everything around it to its middle for {dur} seconds. Then it closes.', 'En flekk som trekker alt rundt seg inn mot midten i {dur} sekunder. Så lukker den seg.'),
    forms: [{ id: 'ellipsis', name: l('Ellipsis', 'Tre prikker'), desc: l('', ''), v: {} }, { id: 'exclamation', name: l('Exclamation Mark', 'Utropstegn'), desc: l('', ''), v: {} }] },
  { id: 'strikeout', hero: 'rune', slot: 'c', name: l('Strike That', 'Stryk det'), element: '', cd: [17, 16, 15, 13], n: {},
    desc: l('', ''),
    forms: [{ id: 'pageone', name: l('Page One', 'Side én'), desc: l('', ''), v: {} }, { id: 'onceagain', name: l('And Again', 'Og en gang til'), desc: l('', ''), v: {} }] },
  { id: 'chapter', hero: 'rune', slot: 'r', name: l('The Last Chapter', 'Siste kapittel'), element: '', cd: same(72), n: { n: same(9), gap: same(0.3), warn: same(0.7), r: same(2.4), mul: same(3.6) },
    desc: l('Writes {n} signs into the sky. They come down one after another, where the pests stand thickest.', 'Skriver {n} tegn på himmelen. De kommer ned ett etter ett, der skadedyrene står tettest.'),
    forms: [{ id: 'epilogue', name: l('Epilogue', 'Etterord'), desc: l('', ''), v: {} }, { id: 'errata', name: l('Misprints', 'Trykkfeil'), desc: l('', ''), v: {} }] },
];

/** Two at 4, 8, 16 and 20; the three at 12 are everybody's (dash12.ts). */
export const talents: readonly TalentDef[] = [
  { id: 'rune4a', level: 4, name: l('Blot', 'Klatt'), desc: l('', ''), v: {} },
  { id: 'rune4b', level: 4, name: l('Margin Notes', 'Margnotater'), desc: l('', ''), v: {} },
  { id: 'rune8a', level: 8, name: l('Bold', 'Fet skrift'), desc: l('', ''), v: {} },
  { id: 'rune8b', level: 8, name: l('Comma', 'Komma'), desc: l('', ''), v: {} },
  { id: 'rune16a', level: 16, name: l('For Good', 'For godt'), desc: l('', ''), v: {} },
  { id: 'rune16b', level: 16, name: l('Second Thoughts', 'Nærmere ettertanke'), desc: l('', ''), v: {} },
  { id: 'rune20a', level: 20, name: l('Footnote', 'Fotnote'), desc: l('', ''), v: {} },
  { id: 'rune20b', level: 20, name: l('Dedication', 'Dedikasjon'), desc: l('', ''), v: {} },
];

/** Rune's ink: how sharply it turns (rad/s) and how far it looks for another; an inked pest that falls within `stay` seconds splashes `mul` onto those within spillR, and each splash is weaker than the last */
export const INK = { turn: 11, look: 7, stay: 6, mul: 0.5, spillR: 2.2, fade: 0.7 } as const;
