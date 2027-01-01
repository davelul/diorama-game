import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went. dmg: to each of the strongest, at most `most`, every `beat` seconds for `lasts` seconds. light: what those within r get when somebody falls at noon */
const wake: Wake = { name: l('High Noon', 'Høylys dag'), desc: l('Every {n} seconds it is noon for a while, whatever the clock says. Everybody gets their own beam.', 'Hvert {n}. sekund blir det midt på dagen en stund, uansett hva klokka er. Alle får sin egen stråle.'), cost: 500, every: 18, power: 1.25, v: { dmg: 85, beat: 0.5, lasts: 5, most: 8, light: 90, r: 2 } };
export const tower: TowerDef = {
  id: 'lens', name: l('Sun Obelisk', 'Solobelisk'), role: l('Beam', 'Stråle'),
  desc: l('A beam that grows hotter the longer it holds. Loves the sun and sulks at night, unless it stands in the light of a stronger Hearth. Sees what hides.', 'En stråle som blir varmere jo lenger den holder. Elsker sol og furter om natta, med mindre den står i lyset fra en sterkere Stjerneild. Ser dem som gjemmer seg.'),
  air: true, ground: true, plot: 'std',
  levels: [{ cost: 95, range: 9.5, dps: 21, count: 1 }, { cost: 85, range: 10, dps: 37, count: 1 }, { cost: 135, range: 10.5, dps: 62, count: 1 }],
  a: { cost: 215, range: 11, dps: 51, count: 3, name: l('Prism Crown', 'Prismekrone'), desc: l('Splits the light. Three beams, three problems fewer.', 'Deler lyset. Tre stråler, tre problemer mindre.') },
  b: { cost: 220, range: 12, dps: 131, count: 1, radius: 1.1, name: l('Sun Mirror', 'Solspeil'), desc: l('One broad beam that sweeps slowly back and forth along the road.', 'Én bred stråle som sveiper langsomt fram og tilbake over veien.') },
  element: '', light: true, modes: [0, 1, 2], tier: 2,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Afterglow', 'Ettergløding'), desc: l('When one falls, the next beam starts half hot.', 'Når én faller, begynner neste stråle halvvarm.'), v: { heat: 0.5 } },
    { name: l('Night Owl', 'B-menneske'), desc: l('Never weaker than {p} % at night. By day a little less.', 'Aldri svakere enn {p} % om natta. Litt mindre om dagen.'), v: { p: 80 }, less: { noon: 1.05 } }],
  sig: l('Whoever falls at noon goes up in light, and it burns the nearest.', 'Den som faller ved høylys dag, går opp i lys, og det svir for de nærmeste.'), regalia: l("Gold cap, sun disc with the owner's colour in the middle.", 'Gulltopp, solskive med eierens farge i midten.'),
};
