/** Words that every page uses. */
import type { L } from '@/core/i18n';
const l = (en: string, no: string): L => ({ en, no });

export const words = {
  common: {
    back: l('Back', 'Tilbake'), close: l('Close', 'Lukk'), ok: l('Very well', 'Greit'), cancel: l('Cancel', 'Avbryt'), confirm: l('Confirm', 'Bekreft'), yes: l('Yes', 'Ja'), no: l('No', 'Nei'),
    on: l('On', 'På'), off: l('Off', 'Av'), auto: l('Auto', 'Auto'), locked: l('Locked', 'Låst'), of: l('of', 'av'), stars: l('stars', 'stjerner'), star: l('star', 'stjerne'), starsN: l('{n} of 3 stars', '{n} av 3 stjerner'), hold: l('Hold', 'Hold'), you: l('You', 'Deg'), player: l('Player {n}', 'Spiller {n}'),
    copy: l('Copy', 'Kopier'), copied: l('Copied', 'Kopiert'), none: l('None', 'Ingen'), seconds: l('{n} s', '{n} s'), wave: l('Wave', 'Bølge'), waveN: l('Wave {n}', 'Bølge {n}'), select: l('Select', 'Velg'), selected: l('Selected', 'Valgt'),
  },
} as const;
