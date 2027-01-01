/** What a player may use: what is there from the start, what quests gave, what came with a Warden or an island. The one place that decides it. */
import type { L } from '@/core/i18n';
import { l } from '@/content/text';
import { heroesBuilt } from '@/content/heroes';
import { PASSIVE_IDS, STAGE_IDS, WEAPON_IDS, type HeroId, type PassiveId, type RelicId, type StageId, type WeaponId } from '../types';
import { ERRANDS } from './errands';
import { FIGURES } from './figures';
import type { SwarmProfile } from './profile';
import { RELIC_IDS, RELICS } from './relics';
import { START_FIGURES, START_PASSIVES, START_STAGES, START_WEAPONS } from './start';

/** the islands by name, for those who have not loaded an island's own file */
export const STAGE_NAMES: Record<StageId, L> = { meadow: l('Bonfire Meadow', 'Bålenga'), pines: l('Whisper Pines', 'Hviskeskogen'), fells: l('Frost Fells', 'Frostvidda'), dunes: l('The Singing Sands', 'Syngesanden'), cinders: l('The Cinders', 'Askeheia'), attic: l('The Night Palace', 'Nattslottet') };
/** and inside a sentence, where the little word before a name follows the name */
export const STAGE_IN: Record<StageId, L> = { meadow: l('on Bonfire Meadow', 'på Bålenga'), pines: l('in the Whisper Pines', 'i Hviskeskogen'), fells: l('on the Frost Fells', 'på Frostvidda'), dunes: l('in the Singing Sands', 'på Syngesanden'), cinders: l('in the Cinders', 'på Askeheia'), attic: l('in the Night Palace', 'i Nattslottet') };
export const openFigures = (p: SwarmProfile): HeroId[] => heroesBuilt().filter((id) => START_FIGURES.includes(id) || p.figures.includes(id));
/** an island opens with a morning on the one before it */
export const openStages = (p: SwarmProfile): StageId[] => STAGE_IDS.filter((id, i) => START_STAGES.includes(id) || p.stages.includes(id) || (p.nights[STAGE_IDS[i - 1]] ?? 0) > 0);
/** the weapon in a Warden's hands may be dealt to everybody as soon as the Warden is open */
export const openWeapons = (p: SwarmProfile): WeaponId[] => { const f = openFigures(p).map((id) => FIGURES[id].weapon); return WEAPON_IDS.filter((id) => START_WEAPONS.includes(id) || f.includes(id) || p.weapons.includes(id)); };
export const openPassives = (p: SwarmProfile): PassiveId[] => PASSIVE_IDS.filter((id) => START_PASSIVES.includes(id) || p.passives.includes(id));
export const openRelics = (p: SwarmProfile): RelicId[] => RELIC_IDS.filter((id) => RELICS[id].start || p.relics.includes(id));
/** one line on how something is opened, for the locked ones */
export function how(kind: 'weapon' | 'passive' | 'relic' | 'figure' | 'stage' | 'night' | 'trait', id: string): L {
  const e = ERRANDS.find((q) => q.gives.some((g) => g.kind === kind && g.id === id)); if (kind === 'stage') { const i = STAGE_IDS.indexOf(id as StageId); if (i < 1) return l('Open from the start.', 'Åpen fra starten.'); const n = STAGE_IN[STAGE_IDS[i - 1]]; return l(`Win a night ${n.en}.`, `Vinn en natt ${n.no}.`); }
  if (kind === 'night') return l('Win the night before it.', 'Vinn natta før denne.'); if (kind === 'trait') { const t = heroesBuilt().flatMap((h) => FIGURES[h].traits).find((q) => q.id === id); return t ? l(`Mastery ${t.at}.`, `Mesterskap ${t.at}.`) : l('Practice.', 'Øvelse.'); }
  if (e) return e.desc; if (kind === 'weapon') { const h = heroesBuilt().find((q) => FIGURES[q].weapon === id && !START_FIGURES.includes(q)); if (h) return l('Comes with its Warden.', 'Følger med vokteren sin.'); } return l('There from the start.', 'Der fra starten.');
}
