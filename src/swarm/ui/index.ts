/** The interface of the Night Horde for the rest of the house: the Camp and what lies on it. (The night itself: hud.ts; pause and report: pages.ts.) */
import type { MenuFlow } from '@/ui/flow';
import type { UI } from '@/ui';
import { installInks } from './icons';
import './icons/icons.css'; import './style/cards.css'; import './style/hud.css'; import './style/pages.css'; import './style/camp.css';
import { DeskScreen } from './screens/desk';
import { BoxScreen } from './screens/box';
import { ErrandScreen } from './screens/errands';
import { AlbumScreen } from './screens/album';

/** Who goes out, where, which night. `room`: only the island and the night, for the room (`lobby.setNight`). Handed to MenuFlow as `desk`. */
export function openDesk(f: MenuFlow, o: { room?: boolean } = {}): void { installInks(); f.ui.open(new DeskScreen(f, !!o.room)); }
export const openBox = (ui: UI): void => { installInks(); ui.open(new BoxScreen(ui)); };
export const openErrands = (ui: UI): void => { installInks(); ui.open(new ErrandScreen(ui)); };
export const openAlbum = (ui: UI): void => { installInks(); ui.open(new AlbumScreen(ui)); };
export { nightPages } from './pages';
