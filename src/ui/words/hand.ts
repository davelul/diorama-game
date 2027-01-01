/** What one brings along: figures, workbench, towers. */
import type { L } from '@/core/i18n';
const l = (en: string, no: string): L => ({ en, no });

export const words = {
  hero: {
    title: l('Figures', 'Figurene'), choose: l('Take {name}', 'Ta {name}'), chosen: l('{name} is ready', '{name} er klar'), unlock: l('Leaves the drawer at {n} stars', 'Kommer ut av skuffen ved {n} stjerner'), have: l('You have {n}', 'Du har {n}'), colour: l('Ribbon colour', 'Båndfarge'), power: l('Power', 'Kraft'), reach: l('Reach', 'Rekkevidde'), crowd: l('Crowds', 'Mengder'), control: l('Control', 'Kontroll'), support: l('Support', 'Støtte'), arms: { bow: l('Bow', 'Bue'), blade: l('Sword', 'Sverd'), quill: l('Magic', 'Magi') }, ability: l('Ability', 'Evne'), great: l('Great ability', 'Den store evnen'),
    colours: [l('Sealing wax', 'Lakkrød'), l('Peacock', 'Påfuglblå'), l('Ochre', 'Oker'), l('Violet', 'Fiolett')],
  },
  bench: { title: l('Workbench', 'Arbeidsbenken'), sub: l('Improvements that stay. Paid for in stars.', 'Forbedringer som varer. Betales i stjerner.'), have: l('{n} stars to spend', '{n} stjerner å bruke'), buy: l('Hang it up', 'Heng den opp'), owned: l('In use', 'I bruk'), back: l('Take it back: {n} stars', 'Ta den tilbake: {n} stjerner'), backMore: l('What was built on it comes down, too.', 'Det som bygger på den, tas også ned.'), tidied: l('The bench has been tidied. Your stars are back in the drawer.', 'Benken er ryddet. Stjernene dine ligger i skuffen igjen.'), either: l('Or instead: {name}', 'Eller heller: {name}'), barred: l('You chose {name}', 'Du valgte {name}'), needs: l('Needs {name} first', 'Krever {name} først'), short: l('{n} stars short', 'Mangler {n} stjerner'), reset: l('Take everything down', 'Ta ned alt'), resetSub: l('All stars come back.', 'Du får alle stjernene tilbake.'), team: l('Helps the whole team', 'Hjelper hele laget'), hero: l('For your figure', 'For figuren din'), cost: l('{n} stars', '{n} stjerner'),
    groups: { bow: l('Weapon', 'Våpen'), body: l('Body', 'Kropp'), purse: l('Purse', 'Pung'), lamp: l('Lamp', 'Lampe'), tools: l('Tools', 'Verktøy'), charms: l('Charms', 'Amuletter') } },
  hand: { title: l('Your hand', 'Hånda di'), sub: l('Eight towers go with you. The rest stay at home.', 'Åtte tårn blir med. Resten blir hjemme.') },
  armoury: { title: l('The Armoury', 'Våpenkammeret'), sub: l('You take the knowledge with you. The stones are on every island.', 'Kunnskapen tar du med deg. Stein er det nok av på hver øy.') },
} as const;
