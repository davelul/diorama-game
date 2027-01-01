/** Everything the page says while it is being fetched. Written into index.html, so it stands alone and stays short. */
import type { DoorWord } from './api';
type L2 = [en: string, no: string];
/** Name of each island, as in its def.ts (tests/door.test.ts keeps them alike). In the order in which the clouds lift. */
export const NAMES: Record<string, L2> = {
  cove: ['Beacon Isle', 'Fyrholmen'], mill: ['Windmill Hill', 'Kornmølla'], stave: ['The Stave Wood', 'Stavskogen'], aurora: ['Aurora Fjord', 'Nordlysfjorden'], garden: ['Moon Garden', 'Månehagen'], temple: ['Drowned Temple', 'Det druknede tempelet'],
  oasis: ['Starwell', 'Stjernebrønnen'], raincity: ['Rain City', 'Regnbyen'], forge: ['Ember Mountain', 'Glofjellet'], aquarium: ['The Sky Reef', 'Himmelrevet'], clouds: ['Cloud Isles', 'Skyøyene'], workshop: ['The Star Forge', 'Stjernesmia'],
};
/** `{n}` is the name of an island */
export const WORDS: Record<DoorWord, L2> = {
  core: ['Climbing above the clouds', 'Klatrer over skyene'], islands: ['Lighting the islands', 'Tenner øyene'], previews: ['Counting the islands', 'Teller øyene'], heroes: ['Waking the Wardens', 'Vekker vokterne'], pests: ['Listening for monsters', 'Lytter etter monstre'],
  level: ['Finding {n}', 'Finner {n}'], swarm: ['Letting the night in', 'Slipper inn natta'], code: ['Feeding the dragons', 'Mater dragene'],
  place: ['Raising {n}', 'Løfter {n}'], paint: ['Mixing the sky', 'Blander himmelen'], unpack: ['Hanging up the stars', 'Henger opp stjernene'], lamp: ['Lighting the Hearth', 'Tenner Stjerneilden'],
};
export const SAY = {
  tagline: ['Keep the fire lit. The island hangs by it.', 'Hold ilden ved like. Øya henger i den.'], loading: ['Loading', 'Laster'], of: ['{a} of {b} MB', '{a} av {b} MB'],
  enter: ['Go in now', 'Gå inn nå'], enterSub: ['The rest follows while you look around.', 'Resten kommer mens du ser deg om.'],
  slow: ['The line is slow. The islands are not going anywhere.', 'Linjen er treg. Øyene ligger der de ligger.'], trouble: ['The line does not answer. We keep knocking.', 'Linjen svarer ikke. Vi banker på igjen.'], again: ['Try again', 'Prøv igjen'],
} satisfies Record<string, L2>;
/** Good advice, one at a time. */
export const LABELS: L2[] = [
  ['Do not lean over the edge. It leans back.', 'Ikke len deg over kanten. Den lener seg tilbake.'],
  ['The monsters only want to get warm. So did the last lot.', 'Monstrene vil bare varme seg. Det ville de forrige også.'],
  ['Twelve islands. The thirteenth sank, and we do not talk about it.', 'Tolv øyer. Den trettende sank, og den snakker vi ikke om.'],
  ['The Hearth must not go out. Everyone remembers why.', 'Stjerneilden må ikke slokne. Alle husker hvorfor.'],
  ['Goblins steal spoons. Nobody has seen them eat soup.', 'Goblinene stjeler skjeer. Ingen har sett dem spise suppe.'],
  ['The stars are genuine. One of them is yours.', 'Stjernene er ekte. Én av dem er din.'],
  ['Dragons are warm to the touch. Do not test it.', 'Drager er varme å ta på. Ikke prøv.'],
  ['Lost and found: one spear, one shadow, several sheep.', 'Hittegods: ett spyd, én skygge, flere sauer.'],
  ['The night guard is new. So was the last one.', 'Nattevakten er ny. Det var den forrige også.'],
  ['Tower doors open inwards. This has been discussed.', 'Tårndørene går innover. Det har vært diskutert.'],
];
