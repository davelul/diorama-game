import type { AbilityDef, HeroDef, TalentDef } from './def';
import { same } from './def';
import { form, talent } from './dash12';
import { l } from '../text';

export const hero: HeroDef = {
  id: 'naal', name: l('Naal', 'Nål'), role: l('Light weaver', 'Lysvever'), title: l('She Who Mends', 'Hun som lapper'),
  desc: l('Spins thread from the light of the Hearths. Once mended a river. It has been polite to her ever since.', 'Spinner tråd av lyset fra Stjerneilden. Har lappet en elv. Den har vært høflig mot henne siden.'),
  bow: { name: l('Bow of Light', 'Buen av lys'), desc: l('The thread pulls every shot on to two more monsters nearby.', 'Tråden drar hvert skudd videre til to monstre til i nærheten.') },
  speed: 6.1, range: 9.5, dmg: 8.8, period: 0.56, arrow: 'needle', arrowSpeed: 32, crit: 0.05, critMul: 2, pierce: 0, bounce: 2, bounceMul: 0.7, ap: 3, burn: 0, burnT: 0, knock: 0,
  element: '', melee: false, steady: true, air: true, echo: 'b',
  abilities: ['haulin', 'stitch', 'lifeline', 'patchwork'],
  unlock: { kind: 'stars', n: 18 },
  ratings: { power: 3, reach: 3, crowd: 4, control: 4, support: 5 },
};

export const abilities: readonly [AbilityDef, AbilityDef, AbilityDef, AbilityDef] = [
  { id: 'haulin', hero: 'naal', slot: 'a', name: l('Haul In', 'Hal inn'), element: '', cd: [9, 8.5, 8, 7], n: { mul: [1.2, 1.5, 1.8, 2.3], far: [6, 7, 8, 9.5], hold: same(0.4), /* of the way: the heavy ones; units: bosses; of the distance: whoever hangs on the same seam */ heavy: same(0.6), boss: same(1.5), along: same(0.5) },
    desc: l('A thread of light catches the first one in its way and pulls it to where she stands. Never nearer the Hearth.', 'En tråd av lys får tak i den første i veien og drar den dit hun står. Aldri nærmere Stjerneilden.'),
    forms: [
      form('fullnet', l('Full Net', 'Full not'), l('Catches up to {n} on the same thread.', 'Får tak i opptil {n} på samme tråd.'), { n: 4 }),
      form('tautthread', l('Taut Thread', 'Stram tråd'), l('Holds the catch for {dur} seconds and everybody hits it {k%} harder meanwhile.', 'Holder fangsten fast i {dur} sekunder, og alle treffer den {k%} hardere så lenge.'), { dur: 1.8, k: 0.25 })] },
  { id: 'stitch', hero: 'naal', slot: 'b', name: l('Stitch', 'Sy sammen'), element: '', cd: [12, 11, 10, 9], n: { n: [5, 6, 7, 9], dur: [5, 5, 5.5, 6.5], mul: [0.9, 1.1, 1.3, 1.6], slow: same(0.5), /* times the hit, in all, between the others */ share: [1.2, 1.2, 1.35, 1.5] },
    desc: l('Sews up to {n} monsters together. They slow down, and what hurts one hurts them all.', 'Syr sammen opptil {n} monstre. De sakker farten, og det som skader én, skader alle.'),
    forms: [
      form('overlock', l('Tight Seam', 'Tett søm'), l('Up to {n} monsters, and the others feel {share} times as much in all as the one that was hit.', 'Opptil {n} monstre, og til sammen kjenner de andre {share} ganger så mye som den som ble truffet.'), { n: 9, /* at rank 4 */ n4: 12, share: 1.8 }),
      form('drawstring', l('Draw Tight', 'Snør igjen'), l('Pulls the first ones back to the middle of the flock and holds them all there for {stun} seconds.', 'Drar de forreste tilbake til midten av flokken og holder alle fast der i {stun} sekunder.'), { max: 6, stun: 1.4 })] },
  { id: 'lifeline', hero: 'naal', slot: 'c', name: l('Lifeline', 'Livline'), element: '', cd: [17, 16, 15, 13], n: { dur: [7, 8, 8.5, 9.5], rate: [0.16, 0.2, 0.24, 0.32], far: [0.15, 0.2, 0.24, 0.32], /* the same two, for the text */ pctRate: [16, 20, 24, 32], pctFar: [15, 20, 24, 32], mul: [0.35, 0.45, 0.55, 0.7], beat: same(0.4), slow: same(0.75), /* how long the thread is, and how long it waits when it has gone slack */ rope: same(12), slack: same(1.5) }, lasts: 'dur',
    desc: l('Ties her to a tower or a friend for {dur} seconds. The tower shoots straight through armour and {pctFar} % further. The friend works {pctRate} % faster, and so does she. Whoever crosses the thread is cut.', 'Knytter henne til et tårn eller en venn i {dur} sekunder. Tårnet skyter tvers gjennom panser og {pctFar} % lenger. Vennen jobber {pctRate} % raskere, og det gjør hun også. Den som krysser tråden, blir kuttet.'),
    forms: [
      form('threecorners', l('Three Corners', 'Tre hjørner'), l('Ties to the next tower as well. Inside the three threads everybody walks {slow%} slower.', 'Knytter seg til enda et tårn. Innenfor de tre trådene går alle {slow%} saktere.'), { slow: 0.3, r: 8 }),
      form('heartstring', l('Heartstring', 'Hjertestreng'), l('Every {k}th monster that is cut gives the Hearth 1 health back, at most {n} each time.', 'Hvert {k}. monster som blir kuttet, gir Stjerneilden 1 helse tilbake, høyst {n} hver gang.'), { k: 6, n: 3 })] },
  { id: 'patchwork', hero: 'naal', slot: 'r', name: l('Light over the Land', 'Lys over landet'), element: '', cd: same(70), n: { heal: [4, 5, 6, 8], shield: [15, 20, 24, 32], dur: same(8), haste: [0.3, 0.4, 0.45, 0.58], /* the same, for the text */ pct: [30, 40, 45, 58] },
    desc: l('Mends and shields the Hearth and shakes every tower free. For {dur} seconds Wardens work {pct} % faster, and towers hit that much harder.', 'Lapper og skjermer Stjerneilden og løsner alle tårn. I {dur} sekunder jobber vokterne {pct} % raskere, og tårnene slår tilsvarende hardere.'),
    forms: [
      form('lining', l('Double Thread', 'Dobbel tråd'), l('Mends the Hearth by {heal} instead of {heal0} and shields it from {shield} damage.', 'Lapper Stjerneilden med {heal} i stedet for {heal0} og skjermer den mot {shield} skade.'), { heal: 11, heal0: 6, shield: 45, /* at rank 4 */ heal4: 13, shield4: 55 }),
      form('tailorsrush', l('Quick Hands', 'Raske hender'), l('Wardens work {haste%} faster, and towers hit that much harder, for {dur} seconds.', 'Vokterne jobber {haste%} raskere, og tårnene slår tilsvarende hardere, i {dur} sekunder.'), { haste: 0.9, dur: 12 })] },
];

/** Two at 4, 8, 16 and 20; the three at 12 are everybody's (dash12.ts). */
export const talents: readonly TalentDef[] = [
  talent('naal4a', 4, l('One More', 'Ett sting til'), l('The light goes on to one more, each a little weaker.', 'Lyset går videre til ett monster til, hvert av dem litt svakere.'), { bounce: 1, mul: 0.64 }),
  talent('naal4b', 4, l('Full Circle', 'Rundt og tilbake'), l('The last jump goes back to the first.', 'Det siste hoppet går tilbake til den første.'), { mul: 0.5 }),
  talent('naal8a', 8, l('Both Hands', 'Med begge hender'), l('The heavy ones come the whole way too.', 'De tunge kommer også hele veien.'), {}),
  talent('naal8b', 8, l('Loose End', 'Løs ende'), l('When one in the seam falls, another is sewn on.', 'Når en i sømmen faller, blir en annen sydd på.'), { r: 4, most: 6 }),
  talent('naal16a', 16, l('Long Line', 'Lang line'), l('The thread holds for half as long again.', 'Tråden holder halvannen gang så langt.'), { rope: 18 }),
  talent('naal16b', 16, l('Safe Knot', 'Sikker knute'), l('When the thread lets go, nothing can jam the tower for {dur} seconds more.', 'Når tråden slipper, kan ingenting sette tårnet fast de neste {dur} sekundene.'), { dur: 10, rate: 0.5, friend: 3 }),
  talent('naal20a', 20, l('Everybody Home', 'Alle hjem'), l("Her friends' abilities are ready sooner.", 'Evnene til vennene hennes blir klare tidligere.'), { back: 1 / 3 }),
  talent('naal20b', 20, l('Not Yet', 'Ikke ennå'), l('If the Hearth is about to go out while this is ready, it happens by itself. Once per island.', 'Er Stjerneilden i ferd med å slukne mens denne er klar, skjer den av seg selv. Én gang per øy.'), {}),
];
