/**
 * Net proving ground: a top-down map without any 3D, so that several pages run at full speed on one machine.
 * `/?shot=1&lab=net&net=local` in two tabs (or `&net=peer`, `&broker=localhost:9000`). `&host=1` opens a room, `&join=ABCDE` enters one, `&bot=1` plays by itself, `&auto=2` starts when that many are in.
 * The mouse aims and shoots, its right button and Q E R use the abilities where it points, space dashes, F pays.
 * Everything is reachable from the console / tests as `__net`.
 */
import type { LabFactory } from './index';
import { loadDef } from '@/levels';
import type { AbilitySlot, HeroId, LevelId, SimEvent } from '@/sim/types';
import { HERO_IDS } from '@/sim/types';
import { createLobby, describeNetError, type NetLaunch, type NetNotice, type NetSession } from '@/net';

const COL = ['#d8a24a', '#5fa8a0', '#c8644c', '#8d7cc0'];
const lab: LabFactory = (_engine, p) => {
  const lobby = createLobby(p); const box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;background:#17140f;color:#e8dcc4;font:14px/1.4 monospace;z-index:99'; box.innerHTML = '<canvas style="position:absolute;inset:0"></canvas><pre style="position:absolute;left:12px;top:8px;margin:0;white-space:pre-wrap"></pre>'; document.body.append(box);
  const cv = box.querySelector('canvas')!, g = cv.getContext('2d')!, pre = box.querySelector('pre')!; const keys = new Set<string>();
  /** the mouse as a hand: it aims, its button shoots, Q E R and its other button use the abilities where it points */ const hand = { x: 0, z: 0, on: false, down: false, cast: [] as AbilitySlot[] }, K: Record<string, AbilitySlot> = { KeyQ: 'b', KeyE: 'c', KeyR: 'r' }; addEventListener('pointermove', (e) => { const k = Math.min(innerWidth / 64, innerHeight / 56); hand.x = (e.clientX - innerWidth / 2) / k; hand.z = (e.clientY - innerHeight / 2) / k; hand.on = true; }); addEventListener('pointerdown', (e) => { if (e.button === 2) hand.cast.push('a'); else hand.down = true; }); addEventListener('pointerup', () => { hand.down = false; }); addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('keydown', (e) => { keys.add(e.code); if (!e.repeat && K[e.code]) hand.cast.push(K[e.code]); if (e.code === 'Space' && !e.repeat) st.session?.send(st.session.slot, { t: 'dash' }); }); addEventListener('keyup', (e) => keys.delete(e.code));
  const st = { lobby, session: null as NetSession | null, launch: null as NetLaunch | null, playing: false, error: '', notices: [] as NetNotice[], events: {} as Record<string, number>, frames: 0, over: 0, jumps: { worst: 0, back: 0 }, drive: null as null | ((t: number) => { mx: number; mz: number }) };
  (window as unknown as { __net: typeof st }).__net = st; const bot = p.has('bot'), name = p.get('name') ?? 'Player', hero = (p.get('hero') ?? HERO_IDS[Math.floor(Math.random() * 4)]) as HeroId;
  lobby.onLaunch = async (l) => {
    st.launch = l; st.playing = false; const d = await loadDef(l.setup.levelId); l.progress(0.5); await new Promise((r) => setTimeout(r, +(p.get('load') ?? 200))); if (st.launch !== l) return; const s = st.session = l.createSession(d); s.net.on((n) => { if (n) st.notices.push(n); });
    try { await l.ready(); st.playing = true; } catch (e) { st.error = String((e as Error).message); }
  };
  lobby.onRunOver = () => { st.session = null; st.over++; };
  lobby.onChange(() => { const n = +(p.get('auto') ?? 0); if (n && lobby.state.isHost && !lobby.state.starting && !st.launch && lobby.state.players.length >= n) queueMicrotask(() => { if (!st.launch) { lobby.setLevel((p.get('level') ?? 'testbed') as LevelId, 'proper', 'campaign'); lobby.start(); } }); });
  const go = p.has('host') ? lobby.create({ name, hero }) : p.get('join') ? lobby.join(p.get('join')!, { name, hero }) : null; go?.catch((e: Error) => { st.error = e.message; });
  let last = performance.now(), prev = { x: 0, z: 0, vx: 0, vz: 0, n: 0 };
  const frame = (t: number): void => {
    requestAnimationFrame(frame); const dt = Math.min(0.05, (t - last) / 1000); last = t; st.frames++; const s = st.session; const W = cv.width = innerWidth, H = cv.height = innerHeight; g.clearRect(0, 0, W, H);
    if (s) {
      {
        const slot = s.slot, a = t / 900 + slot * 2; const v = st.drive ? st.drive(t) : bot ? { mx: Math.sin(a), mz: Math.cos(a * 0.7) } : { mx: +keys.has('KeyD') - +keys.has('KeyA'), mz: +keys.has('KeyS') - +keys.has('KeyW') };
        const h = s.state.heroes[slot], dx = h ? hand.x - h.x : 0, dz = h ? hand.z - h.z : 0; s.setInput(slot, { ...v, pour: keys.has('KeyF'), focus: 0, aim: Math.atan2(dx, dz), dist: Math.hypot(dx, dz), atk: hand.on ? (hand.down ? 2 : 1) : 0 });
        for (const c of hand.cast.splice(0)) s.send(slot, { t: 'cast', slot: c, x: hand.x, z: hand.z });
        if (bot && !st.drive && Math.random() < 0.01) s.send(slot, { t: 'dash' }); if (bot && !st.drive && Math.random() < 0.02) s.send(slot, { t: 'ready', on: true });
      }
      s.update(dt); for (const e of s.drainEvents() as SimEvent[]) st.events[e.e] = (st.events[e.e] ?? 0) + 1;
      const k = Math.min(W / 64, H / 56), X = (x: number): number => W / 2 + x * k, Z = (z: number): number => H / 2 + z * k, a = s.alpha, mix = (u: number, v: number): number => u + (v - u) * a;
      g.strokeStyle = '#4a4034'; g.lineWidth = 3 * k; for (const q of s.def.paths) { g.beginPath(); q.pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke(); }
      g.fillStyle = '#6b5d48'; for (const q of s.def.plots) g.fillRect(X(q.x) - k, Z(q.z) - k, 2 * k, 2 * k); g.fillStyle = '#ffd27a'; g.beginPath(); g.arc(X(s.def.lamp.x), Z(s.def.lamp.z), k, 0, 7); g.fill();
      g.fillStyle = '#b9c7a2'; for (const q of s.state.towers) g.fillRect(X(q.x) - k * 0.7, Z(q.z) - k * 0.7, 1.4 * k, 1.4 * k);
      g.fillStyle = '#a4523c'; for (const e of s.state.enemies) { g.beginPath(); g.arc(X(mix(e.px, e.x)), Z(mix(e.pz, e.z)), 0.4 * k * e.scale, 0, 7); g.fill(); }
      g.fillStyle = '#fff'; for (const q of s.state.projectiles) g.fillRect(X(mix(q.px, q.x)) - 1.5, Z(mix(q.pz, q.z)) - 1.5, 3, 3); g.fillStyle = '#e2b64e'; for (const q of s.state.pickups) g.fillRect(X(mix(q.px, q.x)) - 1, Z(mix(q.pz, q.z)) - 1, 3, 3);
      for (const h of s.state.heroes) { if (h.state === 'gone') continue; const x = mix(h.px, h.x), z = mix(h.pz, h.z); g.fillStyle = COL[h.color] ?? '#fff'; g.beginPath(); g.arc(X(x), Z(z), 0.6 * k, 0, 7); g.fill(); g.globalAlpha = 1; g.fillText(h.name, X(x) + 8, Z(z) - 8);
        if (h.id === s.slot && dt > 0.004) { const vx = (x - prev.x) / dt, vz = (z - prev.z) / dt; if (++prev.n > 60 && h.dashT <= 0) { const j = Math.hypot(vx - prev.vx, vz - prev.vz); st.jumps.worst = Math.max(st.jumps.worst, j); } prev = { x, z, vx, vz, n: prev.n }; } }
    }
    const L = lobby.state, n = s?.net; pre.textContent = `${L.status}${L.error ? ' ' + describeNetError(L.error) : ''}  room ${L.code || '-'}  ${L.isHost ? 'host' : 'guest'}${st.error ? '  ! ' + st.error : ''}\n${L.players.map((q) => `  ${q.name} (${q.hero})${q.isHost ? ' *' : ''} ${q.ping} ms ${q.ready ? 'ready' : ''} ${Math.round(q.progress * 100)}%${q.away ? ' away' : ''}`).join('\n')}` + (s && n ? `\n${n.phase}  rtt ${n.rtt.toFixed(0)} ms  tick ${s.state.tick}  wave ${s.state.wave} ${s.state.phase}  gold ${s.state.gold}  pests ${s.state.enemies.length}\n${st.notices.slice(-4).map((q) => q.t + ' ' + q.name).join('\n')}` : '\nH host   J join   L start');
  };
  requestAnimationFrame(frame);
  addEventListener('keydown', (e) => { if (e.code === 'KeyH') void lobby.create({ name, hero }); if (e.code === 'KeyJ') { const c = prompt('Code'); if (c) void lobby.join(c.toUpperCase(), { name, hero }); } if (e.code === 'KeyL') { lobby.setLevel((p.get('level') ?? 'testbed') as LevelId, 'proper', 'campaign'); lobby.start(); } });
  return { update() { /* runs its own loop */ }, dispose() { lobby.leave(); box.remove(); } };
};
export default lab;
