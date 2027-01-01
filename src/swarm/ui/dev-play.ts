/** The real night without the picture, for the dev page (`/?page=night&screen=play`): real rules, real glue (src/swarm/run.ts), real rooms (`&net=local`, second window with `&join=CODE`), dots instead of monsters. Nothing here needs WebGL, so a whole night can be played through in a minute by a script. */
import { PerspectiveCamera, Vector3 } from 'three';
import type { Engine } from '@/render/engine';
import { tr } from '@/core/i18n';
import { createLobby, netStatusText, type NetLobby } from '@/net';
import { MenuFlow, type UI } from '@/ui';
import { NightRun, type NetNight, type NightHost } from '../run';
import { LocalSwarmSession } from '../session';
import { loadStage } from '../stages';
import { FF, type SwarmSession, type SwarmState } from '../types';
import type { SwarmView } from '../view';
import type { NightRequest } from './api';
import { openDesk } from './index';

const HUE = ['#ff8a5c', '#5cc8ff', '#ffd45c', '#c58cff'];
/** what NightRun wants of an engine and a view: a camera that follows, and something to look at */
class Table {
  yaw = 0; yawOff = 0; zoom = 1; dist = 30; readonly cam = new PerspectiveCamera(38, 1, 0.1, 400); readonly cv = document.createElement('canvas'); private readonly v = new Vector3(); on = true;
  readonly engine = { dof: { aperture: 0 }, busy: false, camera: this.cam, focus: new Vector3(), container: document.getElementById('stage')! } as unknown as Engine;
  constructor(private readonly slot: () => number) { this.cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;background:#34594f'; this.engine.container.append(this.cv); }
  events(): void {}
  dispose(): void { this.cv.remove(); }
  update(s: SwarmState): void {
    const me = s.heroes[this.slot()] ?? s.heroes[0], W = innerWidth, H = innerHeight, c = this.cam, a = (this.yawOff * Math.PI) / 180, d = this.dist / this.zoom * (W < H ? 1.35 : 1); this.yaw = this.yawOff; c.aspect = W / H; c.position.set(me.x + Math.sin(a) * d * 0.62, d * 0.78, me.z + Math.cos(a) * d * 0.62); c.lookAt(me.x, 0, me.z); c.updateProjectionMatrix(); c.updateMatrixWorld(); if (!this.on) return;
    if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; } const g = this.cv.getContext('2d')!; g.clearRect(0, 0, W, H);
    const dot = (x: number, z: number, r: number, col: string): void => { const v = this.v.set(x, 0, z).project(c); if (Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) return; g.fillStyle = col; g.beginPath(); g.arc((v.x * 0.5 + 0.5) * W, (0.5 - v.y * 0.5) * H, Math.max(1.5, (r * H) / d), 0, 7); g.fill(); };
    for (const p of s.shrines) dot(p.x, p.z, p.r, p.state === 'done' ? '#ffffff12' : '#fff3'); for (const x of s.drops) dot(x.x, x.z, 0.14, x.kind.includes('chest') ? '#ffc93c' : '#7fe3ff'); for (const f of s.foes) dot(f.x, f.z, f.flags & FF.BOSS ? 1.6 : 0.42, f.flags & FF.BOSS ? '#8f1f3b' : '#1b1f3d'); for (const p of s.shots) dot(p.x, p.z, 0.12, '#fff'); for (const x of s.heroes) if (x.state !== 'gone') dot(x.x, x.z, 0.5, HUE[x.color % 4]);
  }
}
export interface DevTable { run: NightRun | null; lobby: NetLobby; flow: MenuFlow; tick(dt: number): void; dispose(): void }
/** menus and nights in a circle: Camp, night, report, Camp … */
export function playTable(ui: UI): DevTable {
  let run: NightRun | null = null, table: Table | null = null; const lobby = createLobby();
  const end = (): void => { run?.dispose(); run = null; T.run = null; table = null; ui.input.menuMode = true; }, leave = (then: () => void): void => { end(); then(); };
  const enter = (req: NightRequest, session: SwarmSession, net: NetNight | null, stage: Awaited<ReturnType<typeof loadStage>>): void => {
    const view = (table = new Table(() => session.slot)), room = (): void => { lobby.endRun(); leave(() => flow.lobby()); }, again = (to: Partial<NightRequest['setup']> = {}): void => { end(); void start({ ...req, setup: { ...req.setup, ...to, seed: req.setup.seed + 1, players: flow.nightPlayers(req.setup.players) } }); };
    const host: NightHost = {
      engine: view.engine, ui, mine: () => !r.net || (r.session.isHost && lobby.state.players.length < 2), tr, note: (n) => (n.hostPaused && !r.session.isHost ? netStatusText.hostPaused : undefined),
      pauseOptions: () => ({ ...(r.net ? {} : { onRestart: () => again() }), onQuit: () => { if (r.net) { lobby.leave(); leave(() => flow.nightDesk()); } else r.finish(); }, ...(!r.net ? { onInvite: async () => { const old = r.session as LocalSwarmSession, n = await lobby.openNight(flow.profile(), () => ({ setup: req.setup, stage, slot: old.slot, sim: old.sim, alpha: old.alpha, paused: old.paused })); r.swap(n); return lobby.state.code; } } : {}), ...(r.net && r.session.isHost ? { onLobby: room } : {}), lobby: r.net ? lobby : null }),
      reportOptions: () => ({ onAgain: () => { if (r.net) room(); else again(); }, onNext: (stage, night) => { if (r.net) { lobby.setNight({ stage, night, mode: 'night', vows: [...req.setup.vows] }); room(); } else again({ stage, night }); }, onDesk: () => { if (r.net) lobby.leave(); leave(() => flow.nightDesk()); }, onHome: () => { if (r.net) lobby.leave(); leave(() => flow.menu()); }, onLobby: r.net ? () => { if (r.session.isHost) room(); else leave(() => flow.lobby()); } : undefined }), recalled: () => leave(() => flow.lobby()), lost: (c) => { console.log('[v] lost ' + c); leave(() => flow.nightDesk()); },
    };
    flow.close(); const r: NightRun = new NightRun(host, session, net?.net ?? null, stage, view as unknown as SwarmView, req.setup, req.date); run = T.run = r; ui.input.menuMode = false;
  };
  const start = async (req: NightRequest): Promise<void> => { end(); const stage = await loadStage(req.setup.stage); enter(req, new LocalSwarmSession(req.setup, stage), null, stage); };
  const flow = new MenuFlow(ui, { lobby, startRun: () => {}, startNight: (q) => { if (!q.online) void start(q); }, desk: openDesk });
  lobby.onNight = (l) => { void (async () => { end(); const stage = await loadStage(l.setup.stage); l.progress(0.5); const s = l.createSession(stage); l.progress(1); await l.ready(); enter({ setup: l.setup, online: true }, s, s, stage); })(); }; lobby.onRunOver = () => { if (run?.over) run.recall = true; else if (run) leave(() => flow.lobby()); };
  const T: DevTable = { run, lobby, flow, tick(dt) { run?.tick(dt); }, dispose() { end(); lobby.leave(); } }; return T;
}
