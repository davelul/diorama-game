/**
 * The one ability of a Warden at night (slot a), in the night's own words: by day its text speaks of roads and towers, and out here are neither.
 * A page shows it as soon as the rules name it (`ability` in content/Wardens.ts), the HUD as soon as a Warden carries its clock (`aAt`, `aMax`).
 */
import type { L } from '@/core/i18n';
import { l } from '@/content/text';
import { UI_ICONS, type UiIcon } from '@/ui/icons';
import { FIGURES } from '../content/figures';
import type { HeroId, SwarmHero } from '../types';

export interface NightAbility { id: string; name: L; desc: L; icon: UiIcon }
const A = (id: string, name: [string, string], desc: [string, string], /** until it has been drawn */ like: UiIcon): NightAbility => ({ id, name: l(...name), desc: l(...desc), get icon() { return (UI_ICONS as string[]).includes(id) ? id as UiIcon : like; } });
const LIST = [
  A('rootarrow', ['Root Arrow', 'Rotpil'], ['Three arrows. Whoever they hit grows fast, and so do the nearest ones.', 'Tre piler. De som blir truffet, gror fast, og det gjør de nærmeste også.'], 'arrowrain'),
  A('goldseam', ['Gold Seam', 'Gullsøm'], ['Dashes through them and leaves a seam of gold. A moment later it bursts.', 'Bykser gjennom flokken og etterlater en søm av gull. Et øyeblikk senere sprekker den.'], 'goldseam'),
  A('inkline', ['Draw the Line', 'Sett strek'], ['Draws a line. Nobody on foot crosses it for a while.', 'Setter en strek. Ingen til fots kommer over den på en stund.'], 'quill'),
  A('punchbolt', ['Punch Bolt', 'Dundrebolt'], ['One heavy bolt through all of them. They end up further away.', 'Én tung bolt gjennom hele rekka. De havner lenger unna.'], 'punchbolt'),
  A('flareup', ['Flare Up', 'Bluss opp'], ['Those who burn go off. Those who do not, do now.', 'De som brenner, smeller. De som ikke brenner, gjør det nå.'], 'strike'),
  A('haulin', ['Haul In', 'Hal inn'], ['A line of light that gathers up to six of them in front of her.', 'En line av lys som samler opptil seks av dem foran henne.'], 'stitch'),
  A('calledhome', ['Called Home', 'Kalt hjem'], ['The hammer lands there. Press again, and it comes home through whoever is in between.', 'Hammeren lander der. Trykk igjen, så kommer den hjem gjennom alle som står mellom.'], 'hammer'),
  A('fetch', ['Fetch', 'Hent'], ['Glo picks up the biggest of them and drops it on the rest.', 'Glo plukker opp den største og slipper den på resten.'], 'flame'),
  A('leap', ['Leap', 'Sprang'], ['Over their heads and down hard. What flies comes down with her.', 'Over hodene på dem og hardt ned. Det som flyr, blir med ned.'], 'up'),
  A('shadowstep', ['Shadow Step', 'Skyggesteg'], ['Steps away and leaves a copy. They go for the copy. Press again to trade back.', 'Tar et skritt til side og setter igjen en kopi. De går løs på kopien. Trykk igjen for å bytte tilbake.'], 'dash'),
];
const BY: Record<string, NightAbility> = Object.fromEntries(LIST.map((a) => [a.id, a]));
/** who has which, for the page that shows the interface alone */
export const ABILITY_OF: Record<string, string> = { linnea: 'rootarrow', saga: 'goldseam', rune: 'inkline', tinn: 'punchbolt', flint: 'flareup', naal: 'haulin', tora: 'calledhome', embla: 'fetch', ylva: 'leap', ravn: 'shadowstep' };
export const nightAbility = (h: HeroId): NightAbility | null => BY[(FIGURES[h] as { ability?: string }).ability ?? ''] ?? null;
/** what stands on the tile, also where the rules have a clock and no name yet */
export const abilityTile = (h: HeroId): NightAbility | null => nightAbility(h) ?? BY[ABILITY_OF[h] ?? ''] ?? null;
/** seconds left and the whole of it; null = tonight's rules have no such thing. `aAt` is the moment it is ready again, so that it costs nothing on the line while time passes. */
export function abilityClock(x: SwarmHero, time: number): { left: number; of: number; /** a second press counts right now */ again: boolean } | null {
  const q = x as SwarmHero & { aAt?: number; aMax?: number; againAt?: number }; if (q.aMax === undefined) return null; return { left: Math.max(0, (q.aAt ?? 0) - time), of: q.aMax || 1, again: (q.againAt ?? 0) > time };
}
