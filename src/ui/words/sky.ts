/** The wave to come and everything that announces it. Texts of docs/round4/monsters.md: the names of the waves 9.3, a line for each 9.4, the warnings for the air 12.11, and what names monsters 13. */
import type { L } from '@/core/i18n';
const l = (en: string, no: string): L => ({ en, no });

export const words = {
  /** one per wave; a few are picked by content (boss, first flyers …) */
  waves: {
    1: l('Somebody down there has smelled the fire.', 'Noen der nede har luktet ilden.'),
    2: l('They have told the others.', 'De har sagt det til de andre.'),
    3: l('The others have brought spoons.', 'De andre har tatt med skjeer.'),
    4: l('This is no longer a coincidence.', 'Dette er ikke lenger tilfeldig.'),
    5: l('Word has got around under the clouds.', 'Ryktet går under skyene.'),
    6: l('Somebody has made them a map.', 'Noen har tegnet kart til dem.'),
    7: l('They sing on the way now. Not well.', 'Nå synger de på veien. Ikke pent.'),
    8: l('It must be very quiet down there by now.', 'Det må være svært stille der nede nå.'),
    9: l('This would be a good time to have built more.', 'Nå hadde det vært fint å ha bygget mer.'),
    10: l('The lights are going out all along the road.', 'Lysene slukner langs hele veien.'),
    /** the last but one, whatever its number */ nearly: l('One more after this. Probably.', 'Én til etter denne. Antakelig.'),
    more: [
      l('They have started to take turns.', 'De har begynt å gå skift.'), l('Nobody is counting any more. Except us.', 'Ingen teller lenger. Bortsett fra oss.'), l('The night is long. So is the queue.', 'Natta er lang. Det er køen også.'),
      l('Still here. So are they.', 'Fortsatt her. Det er de også.'), l('Even the moon has gone to bed.', 'Selv månen har gått og lagt seg.'), l('They ask if there is any soup left.', 'De spør om det er mer suppe.'),
    ],
    boss: l('{name}', '{name}'),
  },
  /** what kind of wave it is, on the card */
  themes: {
    mixed: l('On the march', 'På marsj'), rush: l('In a hurry', 'Det haster'), column: l('In step', 'I takt'), armour: l('Stone and iron', 'Stein og jern'), air: l('From the air', 'Fra lufta'), hunt: l('Hunters', 'Jegere'),
    siege: l('After the towers', 'Ute etter tårnene'), wall: l('The shield wall', 'Skjoldmuren'), drop: l('Landing party', 'Landgang'), debut: l('New: {name}', 'Ny: {name}'), miniboss: l('Half-time: {name}', 'Halvveis: {name}'), boss: l('{name}', '{name}'),
  },
  titles: { boss: l('Last wave', 'Siste bølge'), miniboss: l('Half-time', 'Halvveis'), coming: l('{name} has smelled the fire.', '{name} har luktet ilden.') },
  air: {
    title: l('From the air', 'Fra lufta'), air: l('Air', 'Luft'), ground: l('Ground', 'Bakke'), both: l('Air and ground', 'Luft og bakke'),
    /** in the card, as long as it is true */ noneYet: l('Nothing reaches them yet', 'Ingenting når dem ennå'), little: l('Little reaches them', 'Lite når dem'), enough: l('These reach them: {towers}', 'Disse når dem: {towers}'),
    sides: { left: l('from the left', 'fra venstre'), right: l('from the right', 'fra høyre'), far: l('from the far side', 'fra den andre siden'), near: l('from this side', 'fra denne siden') },
    /** for a screen reader, and under the pointer */ aria: l('From the air, {side}: {kinds}', 'Fra lufta, {side}: {kinds}'), look: l('Look that way', 'Se dit'), and: l('and', 'og'),
    /** the setting: the ways over the island */ paths: l('Flight paths', 'Flyveier'), pathsWhen: { always: l('Always', 'Alltid'), build: l('When building', 'Når du bygger'), off: l('Off', 'Av') },
    /** the slip when no tower reaches the air; {kinds} in the plural, lower case in Norwegian */
    none: l('Nothing here reaches the air', 'Ingen tårn her når opp i lufta'),
    help2: l('{kinds} next, and you are alone about them. {a} or {b} would help.', 'Neste gang kommer {kinds}, og du er alene om dem. {a} eller {b} ville hjelpe.'), two: l('{kinds} next. {a} or {b} can reach them.', 'Neste gang kommer {kinds}. {a} eller {b} når dem.'),
    one: l('{kinds} next. {a} can reach them.', 'Neste gang kommer {kinds}. {a} når dem.'), mate: l('{kinds} next. {name} has {a}.', 'Neste gang kommer {kinds}. {name} har {a}.'),
    ours: l('{kinds} next. You will have to do it yourselves.', 'Neste gang kommer {kinds}. Dem må dere ta selv.'), yours: l('{kinds} next. These are yours.', 'Neste gang kommer {kinds}. De er dine.'),
  },
  /** under a name on the plate at the top: what to know about it just now */
  foe: { door: l('From the front: a quarter', 'Forfra: en firedel'), dark: l('The towers cannot see it', 'Tårnene ser den ikke'), pant: l('Out of breath', 'Andpusten') },
} as const;
