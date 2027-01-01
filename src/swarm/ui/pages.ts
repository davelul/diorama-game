/** The two pages the game itself asks for: over a night that waits, and after it. */
import type { UI } from '@/ui';
import type { NightPages } from './api';
import { installInks } from './icons';
import './icons/icons.css'; import './style/cards.css'; import './style/hud.css'; import './style/pages.css'; import './style/camp.css';
import { NightPause } from './screens/pause';
import { NightReportScreen } from './screens/report';
import { readStages } from './rules';

export const nightPages: NightPages = {
  pause(ui: UI, o) { installInks(); const s = new NightPause(ui, o); ui.open(s); return { close: () => s.close() }; },
  report(ui: UI, o) { installInks(); void readStages(); const s = new NightReportScreen(ui, o); ui.open(s); return { close: () => s.close() }; },
};
