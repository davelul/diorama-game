/**
 * What the cabinet knows about a diorama before its level module is loaded: name, place, label text, an engraved emblem and the
 * colours of its evening. `levelInfo(id)` upgrades itself from `src/levels/<id>/def.ts` as soon as that module is there.
 */
import type { L } from '@/core/i18n';
import type { LevelId } from '@/sim/types';
import type { StageId } from '@/swarm/types';
import { CABINET } from '@/content';
import { hasLevel, loadDef } from '@/levels';
import { CAMPAIGN } from '@/content/rosters';
import { draw } from './icons';
import { art } from './icons/places';
import { COLOURS, NIGHTS } from './colours';
import { fileReady, fileUrl, wantFile } from './files';

import { hasStage, loadStage, type StageDef } from '@/swarm/stages';
const { wrap } = draw, l = (en: string, no: string): L => ({ en, no });
export interface LevelInfo { id: LevelId; index: number; name: L; place: L; blurb: L; waves: number; /** backdrop gradient: top, horizon, ground */ sky: [string, string, string]; emblem: string }
const I = (id: LevelId, name: L, place: L, blurb: L, sky: [string, string, string]): LevelInfo => ({ id, index: CABINET.indexOf(id) + 1, name, place, blurb, waves: (CAMPAIGN as Record<string, { waveCount: number }>)[id]?.waveCount ?? 12, sky, emblem: art[id] ?? '' });

const INFO: Record<LevelId, LevelInfo> = Object.fromEntries([
  I('cove', l('Lighthouse Cove', 'Kystfyret'), l('Fig. 1 — Outer coast, Lofoten, 1:87', 'Fig. 1 — Yttersida, Lofoten, 1:87'), l('Fishing village, nine inhabitants. The sea is cast resin and has not been told. The keeper has asked for a quiet night since 1911.', 'Fiskevær, ni innbyggere. Havet er støpt i harpiks, men ingen har sagt det til havet. Fyrvokteren har bedt om en rolig natt siden 1911.'), ['#8fc3d6', '#f2ddb3', '#3f7f86']),
  I('mill', l('The Mill', 'Kornmølla'), l('Fig. 2 — Inland, last week of August, 1:87', 'Fig. 2 — Innlandet, siste uke i august, 1:87'), l('Two brothers, two mills. One got the wind, the other got the brook. They have not spoken since 1887, but both grind until late.', 'To brødre, to møller. Den ene fikk vinden, den andre fikk bekken. De har ikke snakket sammen siden 1887, men begge maler til langt utpå kvelden.'), ['#a9cbd8', '#f0e2b0', '#6f8d4c']),
  I('stave', l('Stave Church Pines', 'Stavkirkeskogen'), l('Fig. 3 — Upper Valdres, 1:87', 'Fig. 3 — Øvre Valdres, 1:87'), l('Stave church, raised about 1180 and tarred every other summer since. The dragons on the roof are there to keep evil out. They have made no mention of moths.', 'Stavkirke, reist omkring 1180 og tjæret annenhver sommer siden. Dragene på taket skal holde det onde ute. Om møll har de ikke sagt noe.'), ['#7f9db0', '#e8c89a', '#33503c']),
  I('aurora', l('Aurora Fjord', 'Nordlysfjorden'), l('Fig. 4 — Finnmark, polar night, 1:87', 'Fig. 4 — Finnmark, mørketid, 1:87'), l('The polar ship Patience, beset since October. The crew describe the situation as stable. The northern lights are hand-dyed silk and may not be touched, although everyone tries.', 'Polarskuta «Tålmod», innefrosset siden oktober. Mannskapet beskriver situasjonen som stabil. Nordlyset er håndfarget silke og skal ikke berøres, men alle prøver.'), ['#0f2340', '#2f8d7d', '#1b3147']),
  I('garden', l('Moon Garden', 'Månehagen'), l('Fig. 5 — Stroll garden, Kyoto style, 1:50', 'Fig. 5 — Spaserhage i Kyoto-stil, 1:50'), l('The gravel is raked every morning, stone side first. The mountain at the back is borrowed and must be returned.', 'Grusen rakes hver morgen, steinene først. Fjellet i bakgrunnen er lånt og skal leveres tilbake.'), ['#26335c', '#d79aa4', '#3b5349']),
  I('temple', l('Drowned Temple', 'Det druknede tempelet'), l('Fig. 6 — The upper lagoon, 1:72', 'Fig. 6 — Øvre lagune, 1:72'), l('The builders could make water do anything except stop. The faces have been holding their breath ever since.', 'Byggmestrene fikk vannet til å gjøre alt unntatt å stoppe. Ansiktene har holdt pusten siden.'), ['#1f6a74', '#9fd8c0', '#134a4d']),
  I('oasis', l('The Oasis', 'Oasen'), l('Fig. 7 — One day’s ride from the nearest shade, 1:87', 'Fig. 7 — En dagsmarsj fra nærmeste skygge, 1:87'), l('Three caravan roads meet here because of the water. The market came for the roads, the doves came for the market. The coin in the dune has not been claimed.', 'Tre karavaneveier møtes her på grunn av vannet. Basaren kom for veienes skyld, duene for basarens. Mynten i sanddynen er ennå ikke avhentet.'), ['#7fc0cf', '#f7d596', '#c98a4a']),
  I('raincity', l('Rain City', 'Regnbyen'), l('Fig. 8 — The lower town, 1:87', 'Fig. 8 — Nedre bydel, 1:87'), l('It has rained here since the glue dried. The residents have stopped mentioning it. Tram Number 9 is on time.', 'Her har det regnet siden limet tørket. Beboerne har sluttet å nevne det. Trikken går i rute.'), ['#2b3350', '#a4566c', '#1f2638']),
  I('forge', l('The Forge', 'Smia'), l('Fig. 9 — Beneath the mountain, 1:60', 'Fig. 9 — Under fjellet, 1:60'), l('The fire has been burning since the diorama was built. The insurance company has been informed. Production: buttons, one at a time.', 'Ilden har brent siden dioramaet ble bygget. Forsikringsselskapet er informert. Produksjon: knapper, én om gangen.'), ['#2a1a1c', '#e2702f', '#3a221c']),
  I('aquarium', l('The Aquarium', 'Akvariet'), l('Fig. 10 — Sea level, 1:1', 'Fig. 10 — Havnivå, 1:1'), l('Filled in 1911 and never emptied. The diver has stopped waving. The pests have learned to hold their breath.', 'Fylt i 1911 og aldri tømt. Dykkeren har sluttet å vinke. Skadedyrene har lært seg å holde pusten.'), ['#0f5670', '#5fd0c4', '#0b3346']),
  I('clouds', l('Cloud Isles', 'Skyøyene'), l('Fig. 11 — Altitude uncertain, 1:200', 'Fig. 11 — Usikker høyde, 1:200'), l('Held up by brass rods. The catalogue asks us not to mention them. The sheep have been counted several times, with different results.', 'Holdes oppe av messingstenger. Katalogen ber oss om ikke å nevne dem. Sauene er talt flere ganger, med ulikt resultat.'), ['#8fb6ea', '#ffe1d2', '#c9b5d6']),
  I('workshop', l('The Workshop', 'Verkstedet'), l('Fig. 12 — This desk, 1:1', 'Fig. 12 — Dette bordet, 1:1'), l('The conservator\'s own desk, at actual size. The coffee is still warm. Everything the pests have learned in the other eleven, they learned from here.', 'Konservatorens eget skrivebord, i full størrelse. Kaffen er fortsatt varm. Alt skadedyrene kan fra de elleve andre, lærte de her.'), ['#3a2a1c', '#f0b765', '#5a3b22']),
].map((x) => [x.id, x])) as Record<LevelId, LevelInfo>;

export const levelColours = (id: LevelId): [string, string] => COLOURS[id] ?? COLOURS.cove;
const wear = ([a, b]: [string, string]): void => { const s = document.documentElement.style; s.setProperty('--lv', a); s.setProperty('--lv-2', b); };
export const tint = (id: LevelId): void => wear(levelColours(id));
/** the interface wears the colours of an arena of Night Swarm */ export const tintNight = (id: StageId): void => wear(NIGHTS[id]);
export const levelInfo = (id: LevelId): LevelInfo => INFO[id] ?? INFO.cove;
export const levelEmblem = (id: LevelId, cls = ''): string => wrap(levelInfo(id).emblem, cls);
/** Takes the wording from the level modules themselves; resolves when all present ones are read. */
let loaded: Promise<void> | null = null;
export const readLevelInfo = (): Promise<void> => (loaded ??= Promise.all(CABINET.filter(hasLevel).map(async (id) => { try { const d = await loadDef(id); Object.assign(INFO[id], { name: d.name, place: d.place, blurb: d.blurb, waves: d.waveCount }); } catch (e) { console.warn('[ui] label for', id, e); } })).then(() => undefined));
export const isBuilt = hasLevel;
/** the arenas of Night Swarm: their words, as soon as they have been read */
const nights = new Map<StageId, StageDef>(); let nightsRead: Promise<void> | null = null;
export const readNights = (): Promise<void> => (nightsRead ??= Promise.all((Object.keys(NIGHTS) as StageId[]).filter(hasStage).map(async (id) => { try { nights.set(id, await loadStage(id)); } catch (e) { console.warn('[ui] label for', id, e); } })).then(() => undefined));
export const nightName = (id: StageId): L | null => nights.get(id)?.name ?? null;
/** Painted pictures: `public/previews/<diorama>.webp`, made by tools/menu-pics.mjs, and `public/swarm/<arena>.webp`. Without one the engraved emblem stays. */
const shot = (id: LevelId | StageId): string => `${id in NIGHTS ? 'swarm' : 'previews'}/${id}.webp`;
export const previewUrl = (id: LevelId | StageId): string => fileUrl(shot(id));
export const previewReady = (id: LevelId | StageId): boolean => fileReady(shot(id));
export const hasPreview = (id: LevelId | StageId): Promise<boolean> => wantFile(shot(id));
/** Hang the picture of a diorama or an arena on an element (`--pic`, class `photo`): at once when it is there, otherwise when it comes. */
export function photo(e: HTMLElement, id: LevelId | StageId): void { const put = (): void => { e.style.setProperty('--pic', `url("${previewUrl(id)}")`); e.classList.add('photo'); }; if (previewReady(id)) put(); else void hasPreview(id).then((ok) => { if (ok) put(); }); }
