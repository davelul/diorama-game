/** Everything the page says while it is being fetched. Written into index.html, so it stands alone and stays short. */
import type { DoorWord } from './api';
type L2 = [en: string, no: string];
/** Name of each diorama, as in its def.ts (tests/door.test.ts keeps them alike). In the order of the cabinet. */
export const NAMES: Record<string, L2> = {
  cove: ['Lighthouse Cove', 'Kystfyret'], mill: ['The Mill', 'Kornmølla'], stave: ['Stave Church Pines', 'Stavkirkeskogen'], aurora: ['Aurora Fjord', 'Nordlysfjorden'], garden: ['Moon Garden', 'Månehagen'], temple: ['Drowned Temple', 'Det druknede tempelet'],
  oasis: ['The Oasis', 'Oasen'], raincity: ['Rain City', 'Regnbyen'], forge: ['The Forge', 'Smia'], aquarium: ['The Aquarium', 'Akvariet'], clouds: ['Cloud Isles', 'Skyøyene'], workshop: ['The Workshop', 'Verkstedet'],
};
/** `{n}` is the name of a diorama */
export const WORDS: Record<DoorWord, L2> = {
  core: ['Finding the key to the cabinet', 'Leter etter nøkkelen til skapet'], previews: ['Dusting the shelves', 'Tørker støv av hyllene'], heroes: ['Waking the figures', 'Vekker figurene'], pests: ['Counting the pests', 'Teller skadedyrene'],
  level: ['Unpacking {n}', 'Pakker ut {n}'], swarm: ['Letting the night in', 'Slipper inn natten'], code: ['Winding everything up', 'Trekker opp alt som skal trekkes opp'],
  place: ['Setting up {n}', 'Setter opp {n}'], paint: ['Mixing the paint', 'Blander malingen'], unpack: ['Hanging the pictures straight', 'Retter på bildene'], lamp: ['Lighting the Lamp', 'Tenner Lampen'],
};
export const SAY = {
  tagline: ['The moths are in the cabinet again.', 'Det er møll i skapet igjen.'], loading: ['Loading', 'Laster'], of: ['{a} of {b} MB', '{a} av {b} MB'],
  enter: ['Go in now', 'Gå inn nå'], enterSub: ['The rest follows while you look around.', 'Resten kommer mens du ser deg om.'],
  slow: ['The line is slow. The cabinet can wait.', 'Linjen er treg. Skapet har god tid.'], trouble: ['The line does not answer. We keep knocking.', 'Linjen svarer ikke. Vi banker på igjen.'], again: ['Try again', 'Prøv igjen'],
} satisfies Record<string, L2>;
/** Small labels, one at a time. */
export const LABELS: L2[] = [
  ['Please do not tap on the glass. They tap back.', 'Vennligst ikke bank på glasset. De banker tilbake.'],
  ['The moths are not part of the exhibition. They have not been told.', 'Møllene er ikke en del av utstillingen. De har ikke fått beskjed.'],
  ['The cabinet has twelve compartments. The thirteenth is a misprint.', 'Skapet har tolv rom. Det trettende er en trykkfeil.'],
  ['The Lamp must not go out. Nobody remembers why.', 'Lampen må ikke slokne. Ingen husker hvorfor.'],
  ['Guided tours every hour. The guide is a beetle.', 'Omvisning hver hele time. Guiden er en bille.'],
  ['The dust is genuine. Everything else is 1:87.', 'Støvet er ekte. Alt annet er 1:87.'],
  ['The cloakroom is closed. The moths have been in there.', 'Garderoben er stengt. Møllene har vært der inne.'],
  ['Lost property: one thimble, one shadow, several buttons.', 'Hittegods: ett fingerbøl, én skygge, flere knapper.'],
  ['The night guard is new. So was the last one.', 'Nattevakten er ny. Det var den forrige også.'],
  ['Hand-made. The hand would like it to be known.', 'Håndlaget. Hånden vil gjerne at det skal komme fram.'],
];
