/**
 * What the map knows about an island before its module is loaded: name, place, its few lines, the three flat colours of its sky, an emblem and a
 * picture. `readLevelInfo()` adds what only `src/levels/<id>/def.ts` can tell: waves, gates and the wonder. The words are docs/round4/world.md 4.0,
 * and def.ts carries the same ones for the HUD; tests/door.test.ts looks that they stay the same.
 */
import type { L } from '@/core/i18n';
import type { LevelId } from '@/sim/types';
import type { StageId } from '@/swarm/types';
import { CABINET } from '@/content';
import { hasLevel, loadDef } from '@/levels';
import { CAMPAIGN } from '@/content/rosters';
import { emblem } from './icons/places';
import { COLOURS, NIGHTS } from './colours';
import { fileReady, fileUrl, wantFile } from './files';
import { hasStage, loadStage, type StageDef } from '@/swarm/stages';

const l = (en: string, no: string): L => ({ en, no });
export interface LevelInfo { id: LevelId; index: number; name: L; place: L; blurb: L; waves: number; /** flat colours of its sky on the map: high, middle, low */ sky: [string, string, string]; /** on the ground and in the air; missing until def.ts has been read */ gates?: number; air?: number; wonders?: L[] }
const I = (id: LevelId, name: L, place: L, blurb: L, sky: [string, string, string]): LevelInfo => ({ id, index: CABINET.indexOf(id) + 1, name, place, blurb, waves: (CAMPAIGN as Record<string, { waveCount: number }>)[id]?.waveCount ?? 12, sky });

const INFO: Record<LevelId, LevelInfo> = Object.fromEntries([
  I('cove', l('Beacon Isle', 'Fyrholmen'), l('The first light you see', 'Det første lyset du ser'), l('The last fishing village above the clouds. The sea came along when the island rose, and goes out every evening to look for the rest of itself.', 'Den siste fiskelandsbyen over skyene. Havet ble med opp da øya steg, og går ut hver kveld for å lete etter resten av seg selv.'), ['#2a6fd6', '#74b8f2', '#c4e6f6']),
  I('mill', l('Windmill Hill', 'Kornmølla'), l('Where the wind is kept', 'Der vinden bor'), l('Two brothers, two mills. One got the wind and the other got the brook. Now the monsters want the bread, and the brothers have started talking again.', 'To brødre, to møller. Den ene fikk vinden og den andre bekken. Nå vil monstrene ha brødet, og brødrene har begynt å snakke sammen igjen.'), ['#3a7cc8', '#93c0e8', '#f4e4d0']),
  I('stave', l('The Stave Wood', 'Stavskogen'), l('Under the oldest roofs', 'Under de eldste takene'), l('The dragons on the roof were carved to scare off something worse. It has taken its time, but now it is on its way up the path.', 'Dragene på taket ble skåret for å skremme noe som var verre. Det har tatt seg god tid, men nå er det på vei opp stien.'), ['#2f78b8', '#82bce0', '#cfe6f0']),
  I('aurora', l('Aurora Fjord', 'Nordlysfjorden'), l('Beyond the last map', 'Bortenfor det siste kartet'), l('The ship Patience froze fast in October. The crew kept the fire going, and the ice kept the ship. Neither wants to be the first to let go.', 'Skuta Tålmod frøs fast i oktober. Mannskapet holdt ilden ved like, og isen holdt på skuta. Ingen av dem vil slippe først.'), ['#2468dc', '#6fb2f8', '#cfe6fb']),
  I('garden', l('Moon Garden', 'Månehagen'), l('Where the moon comes to rest', 'Der månen hviler seg'), l('The gravel is raked every morning, and the pond is kept still so the moon can see itself. Nobody has told the monsters to stay off the moss.', 'Grusen rakes hver morgen, og dammen holdes blikkstille så månen kan speile seg. Ingen har sagt til monstrene at de må holde seg unna mosen.'), ['#1b2f82', '#3c5cb4', '#8f86d0']),
  I('temple', l('Drowned Temple', 'Det druknede tempelet'), l('Older than the clouds', 'Eldre enn skyene'), l('The builders could make water do anything except stay. The stone faces have held their breath for a thousand years. One of them is getting tired.', 'De som bygde her, kunne få vannet til å gjøre alt unntatt å bli. Steinansiktene har holdt pusten i tusen år. Ett av dem begynner å bli sliten.'), ['#1f74cc', '#62bfe8', '#a8e0f0']),
  I('oasis', l('Starwell', 'Stjernebrønnen'), l('Where the desert keeps its stars', 'Der ørkenen gjemmer stjernene sine'), l('At noon you can see stars at the bottom of the well. Three caravans came to find out why, and opened a market instead.', 'Midt på dagen kan du se stjerner nede i brønnen. Tre karavaner kom for å finne ut hvorfor, og så åpnet de et marked.'), ['#3358c4', '#a09cec', '#ffc6c0']),
  I('raincity', l('Rain City', 'Regnbyen'), l('The lower town, inside the cloud', 'Nedre by, midt i skya'), l('The city floats inside its own rain cloud. The residents stopped mentioning it long ago. The dragon tram is on time.', 'Byen svever midt i sin egen regnsky. Folk sluttet å nevne det for lenge siden. Dragetrikken går i rute.'), ['#3a4c9a', '#8a7cc0', '#e8a0a8']),
  I('forge', l('Ember Mountain', 'Glofjellet'), l('In the mouth of the sleeping fire', 'I gapet på den sovende ilden'), l('An old fire dragon sleeps under the mountain. The smiths borrowed its warmth and built a hammer to wake it gently. It is not a gentle hammer.', 'En gammel ilddrage sover under fjellet. Smedene lånte varmen og bygde en hammer for å vekke den forsiktig. Det er ikke en forsiktig hammer.'), ['#4a3f8c', '#b06a90', '#ffa070']),
  I('aquarium', l('The Sky Reef', 'Himmelrevet'), l('A sea without a coast', 'Et hav uten kyst'), l('When the land broke, the reef held on to its water. It is still holding. Please do not ask it to let go.', 'Da landet brast, holdt revet fast på vannet sitt. Det holder ennå. Ikke be det om å slippe.'), ['#16408c', '#2f72b8', '#6cb8d8']),
  I('clouds', l('Cloud Isles', 'Skyøyene'), l('Above the weather', 'Over været'), l('Seven islands and one flock of sheep. The sheep have been counted many times, never with the same result. Some of them are clouds.', 'Sju øyer og én saueflokk. Sauene er talt mange ganger, aldri med samme svar. Noen av dem er skyer.'), ['#2f86ea', '#84c4fa', '#ffdcd0']),
  I('workshop', l('The Star Forge', 'Stjernesmia'), l('Where stars were made', 'Der stjernene ble laget'), l('Every Hearth in the sky was hammered out here. The last smith left one unfinished star on the anvil. The monsters have saved this place for last.', 'Hver stjerneild på himmelen er smidd her. Den siste smeden lot en uferdig stjerne ligge på ambolten. Monstrene har spart dette stedet til sist.'), ['#2c3fa6', '#7470e0', '#ffa6bc']),
].map((x) => [x.id, x])) as Record<LevelId, LevelInfo>;

export const levelColours = (id: LevelId): [string, string] => COLOURS[id] ?? COLOURS.cove;
const wear = ([a, b]: [string, string]): void => { const s = document.documentElement.style; s.setProperty('--lv', a); s.setProperty('--lv-2', b); };
export const tint = (id: LevelId): void => wear(levelColours(id));
/** the interface wears the colours of an arena of the Night Horde */ export const tintNight = (id: StageId): void => wear(NIGHTS[id]);
export const levelInfo = (id: LevelId): LevelInfo => INFO[id] ?? INFO.cove;
export const levelEmblem = (id: LevelId, cls = ''): string => emblem(id, cls);
let loaded: Promise<void> | null = null; const same = (a: L, b: L): boolean => a.en === b.en && a.no === b.no;
/** resolves when every island that is there has been read */
export const readLevelInfo = (): Promise<void> => (loaded ??= Promise.all(CABINET.filter(hasLevel).map(async (id) => { try { const d = await loadDef(id), wonders: L[] = []; for (const m of d.mechs) if (!wonders.some((x) => same(x, m.name))) wonders.push(m.name); Object.assign(INFO[id], { waves: d.waveCount, gates: d.paths.length, air: d.airPaths.length, wonders }); } catch (e) { console.warn('[ui] the facts of', id, e); } })).then(() => undefined));
export const isBuilt = hasLevel;
/** the arenas of the Night Horde: their words, as soon as they have been read */
const nights = new Map<StageId, StageDef>(); let nightsRead: Promise<void> | null = null;
export const readNights = (): Promise<void> => (nightsRead ??= Promise.all((Object.keys(NIGHTS) as StageId[]).filter(hasStage).map(async (id) => { try { nights.set(id, await loadStage(id)); } catch (e) { console.warn('[ui] label for', id, e); } })).then(() => undefined));
export const nightName = (id: StageId): L | null => nights.get(id)?.name ?? null;
/** Painted pictures: `public/previews/<island>.webp` and `public/islands/<island>.webp` (the whole island, cut out), made by tools/menu-pics.mjs, and `public/swarm/<arena>.webp`. Without one the drawing stays. */
const shot = (id: LevelId | StageId): string => `${id in NIGHTS ? 'swarm' : 'previews'}/${id}.webp`, whole = (id: LevelId): string => `islands/${id}.webp`;
export const isleUrl = (id: LevelId): string => fileUrl(whole(id));
export const isleReady = (id: LevelId): boolean => fileReady(whole(id));
export const hasIsle = (id: LevelId): Promise<boolean> => wantFile(whole(id));
export const previewUrl = (id: LevelId | StageId): string => fileUrl(shot(id));
export const previewReady = (id: LevelId | StageId): boolean => fileReady(shot(id));
export const hasPreview = (id: LevelId | StageId): Promise<boolean> => wantFile(shot(id));
/** Hang the picture of an island or an arena on an element (`--pic`, class `photo`): at once when it is there, otherwise when it comes. */
export function photo(e: HTMLElement, id: LevelId | StageId): void { const put = (): void => { e.style.setProperty('--pic', `url("${previewUrl(id)}")`); e.classList.add('photo'); }; if (previewReady(id)) put(); else void hasPreview(id).then((ok) => { if (ok) put(); }); }
