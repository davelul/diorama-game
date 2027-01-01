/** The wave to come and everything that announces it. */
import type { L } from '@/core/i18n';
const l = (en: string, no: string): L => ({ en, no });

export const words = {
  /** one per wave; a few are picked by content (boss, first flyers …) */
  waves: {
    1: l('Someone has left the door ajar.', 'Noen har glemt døra på gløtt.'),
    2: l('They have brought friends.', 'De har tatt med venner.'),
    3: l('And the friends have brought luggage.', 'Og vennene har tatt med bagasje.'),
    4: l('This is no longer a coincidence.', 'Dette er ikke lenger tilfeldig.'),
    5: l('Please do not feed the exhibits to them.', 'Vennligst ikke mat dem med utstillingen.'),
    6: l('The guest list was lost some time ago.', 'Gjestelista ble borte for en stund siden.'),
    7: l('Word has got around.', 'Ryktet har spredt seg.'),
    8: l('The skirting boards are empty. They are all here.', 'Gulvlistene er tomme. Alle er her.'),
    9: l('It would be a good time to have built more.', 'Nå hadde det vært fint å ha bygget mer.'),
    10: l('The night guard has gone home.', 'Nattevakten har gått hjem.'),
    /** the last but one, whatever its number */ nearly: l('One more after this. Probably.', 'Én til etter denne. Antakelig.'),
    more: [
      l('Closing time was hours ago.', 'Det var stengetid for lenge siden.'), l('They have started taking shifts.', 'De har begynt å gå skift.'), l('Nobody is counting any more. Except us.', 'Ingen teller lenger. Bortsett fra oss.'),
      l('The guest book is full.', 'Gjesteboka er full.'), l('Still here. So are they.', 'Fortsatt her. Det er de også.'), l('This was not in the insurance policy.', 'Dette sto ikke i forsikringen.'),
    ],
    boss: l('{name}', '{name}'),
  },
  titles: { boss: l('Last wave', 'Siste bølge'), miniboss: l('Unusually large', 'Uvanlig stor'), coming: l('{name} is on the guest list.', '{name} står på gjestelista.') },
} as const;
