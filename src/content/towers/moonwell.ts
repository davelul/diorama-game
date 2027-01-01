import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went */
const wake: Wake = { name: l('Full Moon', 'Fullmåne'), desc: l('Every {n} seconds all Wardens get their breath back, wherever they are, and everything that stands is whole again.', 'Hvert {n}. sekund får alle voktere pusten tilbake, hvor de enn er, og alt som står, er helt igjen.'), cost: 380, every: 25, power: 1.25, v: {} };
export const tower: TowerDef = {
  id: 'moonwell', name: l('Moonwell', 'Månebrønn'), role: l('Heals, and gives Wardens their breath back', 'Helbreder, og gir voktere pusten tilbake'),
  desc: l('', ''),
  air: false, ground: false, plot: 'std',
  levels: [{ cost: 75 }, { cost: 65 }, { cost: 95 }],
  a: { cost: 150, name: l('Silver Spring', 'Sølvkilde'), desc: l('', '') },
  b: { cost: 150, name: l('Healing Rain', 'Legende regn'), desc: l('', '') },
  element: '', light: true, tier: 3, soon: true,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Drink Deep', 'Drikk dypt'), desc: l('Stand right beside it for two seconds, and you hit harder for a while.', 'Stå helt inntil i to sekunder, så slår du hardere en stund.'), v: {} },
    { name: l('Moon Path', 'Månesti'), desc: l('Wardens near it walk faster. Walls mend a little faster too.', 'Voktere i nærheten går fortere. Hekker gror også litt fortere.'), v: {} }],
  sig: l('Once in every wave it catches the Hearth when it is about to go under half.', 'Én gang i hver bølge griper den inn når Stjerneilden er på vei under halvparten.'), regalia: l('', ''),
};
