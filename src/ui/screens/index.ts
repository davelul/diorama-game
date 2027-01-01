/** Every page that can be opened by name, so that `flow.open('armoury')` works from anywhere. The names are those of the buttons that lead there (`data-k`); `sky` and `feats` are what `opens()` calls two of them. */
import type { MenuFlow } from '../flow';
import { ArmouryScreen } from './armoury';
import { BadgesScreen } from './badges';
import { BenchScreen } from './bench';
import { CabinetScreen } from './cabinet';
import { DrawerScreen } from './drawer';
import { HandScreen } from './hand';
import { HeroScreen } from './hero';
import { HowScreen } from './how';
import { LobbyScreen } from './lobby';
import type { Screen } from './screen';
import { SettingsScreen } from './settings';

const bench = (f: MenuFlow): Screen => new BenchScreen(f.ui), badges = (f: MenuFlow): Screen => new BadgesScreen(f.ui);
export const PAGES: Readonly<Record<string, (f: MenuFlow) => Screen>> = {
  map: (f) => new CabinetScreen(f), online: (f) => new LobbyScreen(f), hero: (f) => new HeroScreen(f), hand: (f) => new HandScreen(f),
  armoury: (f) => new ArmouryScreen(f), bench, sky: bench, drawer: (f) => new DrawerScreen(f.ui), badges, feats: badges,
  how: (f) => new HowScreen(f.ui), settings: (f) => new SettingsScreen(f.ui),
};
