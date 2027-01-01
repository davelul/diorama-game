import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went. sooner: seconds off every ability but the great one; hearth: what the Hearth gets, at most `most` a wave. pace: on `bow` of the branch once it is awake (in place of what bells get). save: the first time in a wave that the Hearth falls under `under` of its health (one that was low when the wave came in gets nothing) */
const wake: Wake = { name: l('Full Moon', 'Fullmåne'), desc: l('Every {n} seconds all Wardens get their breath back, wherever they are, and everything that stands is whole again.', 'Hvert {n}. sekund får alle voktere pusten tilbake, hvor de enn er, og alt som står, er helt igjen.'), cost: 380, every: 25, power: 1.25, v: { sooner: 5, hearth: 2, most: 10, pace: 1.1, save: 5, under: 0.5 } };
export const tower: TowerDef = {
  id: 'moonwell', name: l('Moonwell', 'Månebrønn'), role: l('Heals, and gives Wardens their breath back', 'Helbreder, og gir voktere pusten tilbake'),
  desc: l('Mends walls and knights, gives the Hearth a little after every wave, and lets Wardens nearby use their abilities sooner.', 'Lapper hekker og riddere, gir Stjerneilden litt etter hver bølge, og lar voktere i nærheten bruke evnene igjen tidligere.'),
  air: false, ground: false, plot: 'std',
  // hp: share of its health that whatever has been bitten gets back each four seconds; income: the Hearth, after a wave; bow: how much faster abilities come back; free: how much faster jams run out
  levels: [{ cost: 75, range: 9, hp: 0.04, income: 2, bow: 0.2, free: 1.3 }, { cost: 65, range: 10, hp: 0.055, income: 3, bow: 0.28, free: 1.4 }, { cost: 95, range: 11, hp: 0.07, income: 5, bow: 0.36, free: 1.5 }],
  a: { cost: 150, range: 12, hp: 0.07, income: 5, bow: 0.6, free: 1.5, bonus: 0.3, name: l('Silver Spring', 'Sølvkilde'), desc: l('Wardens near it hardly have to wait. Their great ability fills faster too.', 'Voktere i nærheten trenger nesten ikke å vente. Den store evnen fylles også fortere.') },
  b: { cost: 150, range: 12, hp: 0.12, income: 8, bow: 0.36, free: 2.5, name: l('Healing Rain', 'Legende regn'), desc: l('Rains on everything that has been bitten. Stuck towers come loose much sooner.', 'Regner på alt som er blitt bitt. Tårn som sitter fast, løsner mye fortere.') },
  element: '', light: true, tier: 3,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Drink Deep', 'Drikk dypt'), desc: l('Stand right beside it for two seconds, and you hit harder for a while.', 'Stå helt inntil i to sekunder, så slår du hardere en stund.'), v: { near: 3, stand: 2, harder: 1.15, t: 8 } },
    { name: l('Moon Path', 'Månesti'), desc: l('Wardens near it walk faster. Walls mend a little faster too.', 'Voktere i nærheten går fortere. Hekker gror også litt fortere.'), v: { walk: 1.1, mend: 0.01 } }],
  sig: l('Once in every wave it catches the Hearth when it is about to go under half.', 'Én gang i hver bølge griper den inn når Stjerneilden er på vei under halvparten.'), regalia: l("Gold rim, water lilies in the owner's colour.", 'Kant av gull, vannliljer i eierens farge.'),
};
