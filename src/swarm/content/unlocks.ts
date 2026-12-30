/** What a player may use: what is there from the start, what errands gave, what came with a figure or an arena. The one place that decides it. */
import type { L } from '@/core/i18n';
import { l } from '@/content/text';
import { HERO_IDS } from '@/sim/types';
import { PASSIVE_IDS, STAGE_IDS, WEAPON_IDS, type HeroId, type PassiveId, type RelicId, type StageId, type WeaponId } from '../types';
import { ERRANDS } from './errands';
import { FIGURES } from './figures';
import type { SwarmProfile } from './profile';
import { RELIC_IDS, RELICS } from './relics';
import { START_FIGURES, START_PASSIVES, START_STAGES, START_WEAPONS } from './start';

/** for sentences; the full names stand in the arenas' own files */
export const STAGE_NAMES: Record<StageId, L> = { meadow: l('The Meadow', 'Enga'), pines: l('The Pines', 'Furuskogen'), fells: l('The Fells', 'Vidda'), dunes: l('The Dunes', 'Sanddynene'), cinders: l('The Cinders', 'Askeheia'), attic: l('The Attic', 'Loftet') };
export const openFigures = (p: SwarmProfile): HeroId[] => HERO_IDS.filter((id) => START_FIGURES.includes(id) || p.figures.includes(id));
/** an arena opens with a morning in the one before it */
export const openStages = (p: SwarmProfile): StageId[] => STAGE_IDS.filter((id, i) => START_STAGES.includes(id) || p.stages.includes(id) || (p.nights[STAGE_IDS[i - 1]] ?? 0) > 0);
/** the weapon in a figure's hands may be dealt to everybody as soon as the figure is open */
export const openWeapons = (p: SwarmProfile): WeaponId[] => { const f = openFigures(p).map((id) => FIGURES[id].weapon); return WEAPON_IDS.filter((id) => START_WEAPONS.includes(id) || f.includes(id) || p.weapons.includes(id)); };
export const openPassives = (p: SwarmProfile): PassiveId[] => PASSIVE_IDS.filter((id) => START_PASSIVES.includes(id) || p.passives.includes(id));
export const openRelics = (p: SwarmProfile): RelicId[] => RELIC_IDS.filter((id) => RELICS[id].start || p.relics.includes(id));
/** one line on how something is opened, for the locked ones */
export function how(kind: 'weapon' | 'passive' | 'relic' | 'figure' | 'stage' | 'night' | 'trait', id: string): L {
  const e = ERRANDS.find((q) => q.gives.some((g) => g.kind === kind && g.id === id)); if (kind === 'stage') { const i = STAGE_IDS.indexOf(id as StageId); if (i < 1) return l('Open from the start.', 'Åpen fra starten.'); const n = STAGE_IDS[i - 1]; return l(`Last until dawn in ${STAGE_NAMES[n].en}.`, `Hold ut til daggry ${n === 'meadow' || n === 'fells' || n === 'attic' ? 'på' : 'i'} ${STAGE_NAMES[n].no}.`); }
  if (kind === 'night') return l('Win the night before it.', 'Vinn natta før denne.'); if (kind === 'trait') { const t = HERO_IDS.flatMap((h) => FIGURES[h].traits).find((q) => q.id === id); return t ? l(`Mastery ${t.at}.`, `Mesterskap ${t.at}.`) : l('Practice.', 'Øvelse.'); }
  if (e) return e.desc; if (kind === 'weapon') { const h = HERO_IDS.find((q) => FIGURES[q].weapon === id && !START_FIGURES.includes(q)); if (h) return l('Comes with its figure.', 'Følger med figuren sin.'); } return l('There from the start.', 'Der fra starten.');
}
