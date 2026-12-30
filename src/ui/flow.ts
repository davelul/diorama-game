/** Wires the menu pages to each other and hands the app one finished request: start this run. */
import type { Difficulty, GameMode, HeroId, LevelId, PlayerSetup, RunSetup } from '@/sim/types';
import { CABINET, dailySpecimen, endlessUnlocked, isCleared, totalStars, unlockedHeroes, unlockedLevels, unlockedTowers } from '@/content';
import type { LobbyApi, LobbyProfile } from './lobby-api';
import { normaliseCode } from './lobby-api';
import { t } from './dom';
import { S } from './strings';
import { isBuilt, readLevelInfo, tint } from './levels-info';
import { TIDIED, today } from './store';
import { MenuScreen } from './screens/menu';
import { CabinetScreen } from './screens/cabinet';
import { HeroScreen } from './screens/hero';
import { LobbyScreen } from './screens/lobby';
import type { UI } from './ui';

export interface RunRequest { setup: RunSetup; /** the hero slot on this machine: one entry */ localSlots: number[]; online: boolean; /** daily specimen: the date it belongs to */ date?: string }
export interface FlowOptions {
  lobby: LobbyApi | null;
  startRun(r: RunRequest): void;
  /** the other game, alone: a night of Nattsverm */ startNight?(r: NightRequest): void;
  /** a room this window was in a moment ago (reload, crash): offered as "Back to ABCDE" */ lastRoom?(): string | null;
  /** which diorama to show (blurred, slowly turning) behind the glass, if the app can */ backdrop?(id: LevelId, view: 'menu' | 'cabinet' | 'hero'): void;
  /** fetch the newest release and reload (keeps `?join=…`) */ onReload?(): void;
  /** draw this figure inside the rectangle (CSS px), or stop drawing with null */ portrait?(hero: HeroId | null, rect: DOMRect | null, color: number): void;
}
import type { NightRequest } from '@/swarm/ui/api';
import type { SwarmPlayer } from '@/swarm/types';
export type Party = 'solo' | 'online';

export class MenuFlow {
  levelId: LevelId; difficulty: Difficulty; mode: GameMode = 'campaign'; party: Party = 'solo';
  constructor(readonly ui: UI, readonly o: FlowOptions) {
    const d = ui.store.data; const open = unlockedLevels(ui.store.profile); this.levelId = open.includes(d.lastLevel) ? d.lastLevel : 'cove'; this.difficulty = d.lastDifficulty; void readLevelInfo(); this.settle();
  }
  /** After starting over or bringing in another save: nothing stays chosen that is locked now. */
  settle(): void { const { data: d, profile: p } = this.ui.store; if (!unlockedLevels(p).includes(this.levelId)) this.levelId = 'cove'; if (!unlockedHeroes(p).includes(d.hero)) this.ui.store.update((x) => { x.hero = 'linnea'; }); }
  setParty(p: Party): void { this.party = p; }
  get canOnline(): boolean { return !!this.o.lobby; }
  profile(): LobbyProfile { const d = this.ui.store.data; return { name: d.name || t(S.common.player, { n: 1 }), hero: d.hero, color: d.color, perks: d.profile.perks, stars: totalStars(d.profile), towers: unlockedTowers(d.profile), cleared: CABINET.filter((id) => isCleared(d.profile, id)) }; }
  /** The colours of the interface follow the diorama. */
  look(id: LevelId, view: 'menu' | 'cabinet' | 'hero'): void { tint(id); this.o.backdrop?.(id, view); }

  /** First screen: the menu, or straight into the room when the link carries a code. */
  start(): void { const code = normaliseCode(new URLSearchParams(location.search).get('join') ?? ''); if (code.length === 5 && this.o.lobby) this.lobby(code); else this.menu(); }
  menu(): void { this.reset(); this.look(this.levelId, 'menu'); this.ui.open(new MenuScreen(this)); const st = this.ui.store; if (st.seen(TIDIED)) { st.update((d) => { d.seen = d.seen.filter((x) => x !== TIDIED); }); setTimeout(() => this.ui.toast(t(S.bench.tidied), 7000), 900); } }
  /** The desk of Night Swarm: figure, arena, sewing box. STAND-IN by the lead: the front page. */
  nightDesk(): void { this.menu(); }
  /** the same people again, with what they have won since */ nightPlayers(p: SwarmPlayer[]): SwarmPlayer[] { return p; }
  /** Level select over the menu, so "back" leads there. */
  cabinet(): void { this.reset(); const d = this.ui.store.data; if (unlockedLevels(this.ui.store.profile).includes(d.lastLevel)) this.levelId = d.lastLevel; this.ui.open(new MenuScreen(this)); this.ui.open(new CabinetScreen(this)); }
  lobby(code = ''): void { this.reset(); this.ui.open(new MenuScreen(this)); this.setParty('online'); this.ui.open(new LobbyScreen(this, code)); }
  close(): void { this.o.portrait?.(null, null, 0); this.ui.closeAll(); }
  private reset(): void { this.close(); this.setParty('solo'); }
  pickHero(): void { this.ui.open(new HeroScreen(this)); }
  setHero(id: HeroId, color: number): void { this.ui.store.update((d) => { d.hero = id; d.color = color; }); if (this.o.lobby?.state.status === 'open') this.o.lobby.setProfile({ hero: id, color }); }

  // ---- starting ------------------------------------------------------------------------------------------------------
  private players(): PlayerSetup[] {
const d = this.ui.store.data, perks = [...d.profile.perks];
    return [{ playerId: 'local0', name: d.name, hero: d.hero, color: d.color, perks }];
  }
  begin(): void {
    const mode = this.mode === 'endless' && !endlessUnlocked(this.ui.store.profile, this.levelId) ? 'campaign' : this.mode; this.ui.store.update((d) => { d.lastLevel = this.levelId; d.lastDifficulty = this.difficulty; });
    this.go({ levelId: this.levelId, mode, difficulty: this.difficulty, seed: (Math.random() * 0x7fffffff) | 0, mutators: [], players: this.players(), unlockedTowers: unlockedTowers(this.ui.store.profile), patient: this.ui.store.settings.hints && !this.ui.store.profile.runs });
  }
  daily(): void { const date = today(), d = this.dailySpec(date); this.go({ levelId: d.levelId, mode: 'daily', difficulty: 'proper', seed: d.seed, mutators: [...d.mutators], players: this.players() }, date); }
  dailySpec(date = today()): ReturnType<typeof dailySpecimen> { const built = CABINET.filter(isBuilt); return dailySpecimen(date, built.length ? built : CABINET); }
  private go(setup: RunSetup, date?: string): void { this.close(); this.o.startRun({ setup, localSlots: [0], online: false, date }); }
}
