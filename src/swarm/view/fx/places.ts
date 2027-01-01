/** What breaks, star shrines and their kin, the circle round somebody who is down, and the chest while it opens. */
import { clamp } from '@/core/math';
import { col, rnd } from '@/view/fx/common';
import { BRASS, T, groundWave } from '@/view/fx/recipes';
import { P } from './palette';
import { yawQ, mulQ, Q } from '@/view/fx/solids';
import type { Shrine, ShrineKind } from '../../types';
import type { MakeSystem } from '../types';
import { SEAT } from '../marks';
import { CHEST } from './drops';
import { FK, FO } from './flats';
import { TAU, WHITE, kitOf, smoothstep, type Kit } from './kit';
import { PK } from './paint';
import { SP, ST } from './shapes';

export const CRATE: Record<string, number> = { milkcan: ST.MILKCAN, lantern: ST.LANTERN, lanternjar: ST.LANTERN, snowlantern: ST.SNOWLANTERN, urn: ST.URN, coalpot: ST.COALPOT, slagpot: ST.COALPOT, hatbox: ST.HATBOX };
/** what comes out of it: shards in two colours, and what was inside */
const SHARDS: Record<number, [string, string]> = { [ST.MILKCAN]: ['#8a5a3c', '#f0c88a'], [ST.LANTERN]: ['#f2ead8', '#ffb84a'], [ST.SNOWLANTERN]: ['#eaf4ff', '#bcd8f4'], [ST.URN]: ['#d4794a', '#fff0d2'], [ST.COALPOT]: ['#343a5a', '#ff7a22'], [ST.HATBOX]: ['#e9b64e', '#4f60bc'] };
/** colour of its light: waiting, busy or burning */
const LIT: Record<ShrineKind, [string, string]> = { lamp: ['#3c4a7c', '#a8e0ff'], cursed: ['#5a2ab0', '#b25cff'], scales: ['#a8925a', '#ffe27a'], fountain: ['#4aa8c8', '#7fe6ff'], stall: ['#ffb84a', '#ffd98a'], secret: ['#b9c4d8', '#fff0b8'] };
const RIM: Record<ShrineKind, string> = { lamp: '#ffd27a', cursed: '#c98cff', scales: '#ffe08a', fountain: '#8fe8ff', stall: '#ffd98a', secret: '#fff2c8' };
/** the secret egg of each island: light shell, and the glow when it is touched */ const SHELL: Partial<Record<string, string>> = { meadow: '#cfe0a8', pines: '#a8c8d8', fells: '#dfeaff', dunes: '#f0d0a0', cinders: '#d8a0a0', attic: '#d8c8f4' };

export function breakCrate(kit: Kit, kind: string, x: number, z: number): void {
  const { core } = kit, s = CRATE[kind] ?? ST.URN, [a, b] = SHARDS[s], y = core.y(x, z), ca = col(a), cb = col(b); core.sprites.emit(P.star, x, y + 0.6, z, 0, 0.4, 0, 1.35); core.toss(T.chip, 7, x, y + 0.5, z, 3.6, 5.2, ca, cb, 1.25); core.puff(P.dust, 3, x, y + 0.2, z, 2.4, 1.2, 0.3, 1, core.dust); kit.ring(x, z, 1.7, core.dust, 0.32, WHITE);
  if (s === ST.MILKCAN) { core.toss(T.splinter, 6, x, y + 0.5, z, 3.4, 5, col('#c98f58'), col('#7a4b34'), 1.1); core.puff(P.sawdust, 6, x, y + 0.5, z, 2, 2.4, 0.2, 1.2); core.puff(P.firefly, 3, x, y + 0.6, z, 1.4, 1.6, 0.2, 1, col('#ffe0a0'), col('#ffb03c')); }
  else if (s === ST.LANTERN) { core.puff(P.flame, 4, x, y + 0.2, z, 1, 1.2, 0.3, 1.1); core.puff(P.firefly, 6, x, y + 0.6, z, 1.6, 2, 0.2, 1.2); core.flash(x, y + 1, z, '#ffb84a', 9, 5, 0.3); }
  else if (s === ST.SNOWLANTERN) { core.puff(P.mist, 5, x, y + 0.4, z, 2.6, 1.6, 0.3, 1.2); core.puff(P.rime, 9, x, y + 0.6, z, 2.8, 3, 0.3, 1.3); core.toss(T.pebble, 6, x, y + 0.5, z, 3, 4.6, ca, cb, 1.5); }
  else if (s === ST.COALPOT) { core.puff(P.spark, 9, x, y + 0.5, z, 4, 5, 0.2, 1.2); core.puff(P.soot, 2, x, y + 0.5, z, 1, 1.6, 0.2, 1); core.toss(T.pebble, 5, x, y + 0.5, z, 3, 5, col('#ff7a22'), ca, 1.3); core.flash(x, y + 1, z, '#ff8a3a', 9, 5, 0.3); }
  else if (s === ST.HATBOX) { core.puff(P.foil, 12, x, y + 0.5, z, 2.4, 4.4, 0.3, 1.3, col('#ffe6a0'), ca); core.toss(T.coin, 2, x, y + 0.5, z, 2, 5, ca, ca, 1.6); core.sprites.emit(P.rays, x, y + 0.7, z, 0, 0, 0, 1.3, col('#fff0c0')); }
  else core.puff(P.powder, 4, x, y + 0.4, z, 1.8, 1.4, 0.3, 1.2);
}

export const places: MakeSystem = (c0) => {
  const kit = kitOf(c0)!, { core, things, places: big, under, flats } = kit, p01 = new Map<number, number>(); let open: { x: number; z: number; sx: number; sz: number; n: number; gold: boolean; t: number; gone: number } | null = null, stand = 0;
  /** the lit part of a shrine, blended between its two colours, on a colour of its own per shrine */
  const tint = new Map<number, ReturnType<typeof col>>();
  function shrine(s: Shrine, now: number, dt: number): void {
    const { x, z } = s; if (!kit.near(x, z, Math.max(4, s.r + 1))) return; const y = core.ground.y(x, z), done = s.state === 'done', busy = s.state === 'busy', want = done ? (s.kind === 'lamp' ? 1 : s.kind === 'secret' ? 1 : 0.12) : busy ? 0.25 + 0.75 * s.p : s.kind === 'cursed' || s.kind === 'stall' || s.kind === 'fountain' ? 1 : 0.18, was = p01.get(s.id) ?? want, k = was + (want - was) * Math.min(1, dt * 4); p01.set(s.id, k);
    let cc = tint.get(s.id); if (!cc) { cc = col('#ffffff').clone(); tint.set(s.id, cc); } const pair = LIT[s.kind], flick = s.kind === 'cursed' ? 0.8 + 0.2 * Math.sin(now * 11 + s.id) * Math.sin(now * 7) : 1; cc.copy(col(pair[0])).lerp(col(pair[1]), k); const glow = (0.35 + 0.65 * k) * flick; yawQ(0);
    const put = (shape: number, yy = 0, sc = 1): void => big.push(shape, x, y + yy, z, Q.x, Q.y, Q.z, Q.w, sc, sc, sc, cc, cc, glow);
    if (s.kind === 'lamp' || s.kind === 'cursed') { // turned so that one sees how the claw bends; the crystal hangs free in it, at the broken one upside down and not quite still
      const bad = s.kind === 'cursed', h = bad ? 0.74 : 0.66 + 0.05 * Math.sin(now * 1.6 + s.id) + 0.12 * (done ? 1 : 0), sz = bad ? 1.15 : 1.2; yawQ(-0.85); put(bad ? SP.CURSED : SP.LAMP); if (bad) { const w = 0.06 * Math.sin(now * 2.3) + Math.PI, a = now * 0.5; mulQ(0, Math.sin(a / 2), 0, Math.cos(a / 2), Math.sin(w / 2), 0, 0, Math.cos(w / 2)); } else yawQ(now * (done ? 1.1 : 0.35 + 2.4 * (busy ? s.p : 0))); big.push(SP.STAR, x, y + h + (bad ? 0.62 : 0), z, Q.x, Q.y, Q.z, Q.w, sz, sz, sz, cc, cc, glow * (bad ? 1 : 0.5 + 0.9 * k));
      if (!bad && busy) { /* lit from below, by what fills the ring */ under.push(PK.LIGHT, x, y + 0.17, z, 0.5 + 0.9 * s.p, col('#bfe8ff'), WHITE, 0.5 + 0.5 * s.p, 0, now, s.id, 0.3, 0, 0, 0, 0.4); } } else if (s.kind === 'fountain') put(SP.FOUNTAIN); else if (s.kind === 'stall') put(SP.STALL);
    else if (s.kind === 'scales') { put(SP.SCALES); const a = (busy ? 0.24 : 0.12) * Math.sin(now * (busy ? 3.4 : 1.1)) + (done ? 0.22 : 0); Q.x = 0; Q.y = 0; Q.z = Math.sin(a / 2); Q.w = Math.cos(a / 2); put(SP.BEAMARM, 1.98); }
    else { put(SP.SECRET); if (!done) { const w = busy ? 0.16 * Math.sin(now * 26) : 0.05 * Math.sin(now * 1.3) * Math.max(0, Math.sin(now * 0.31 + s.id)); Q.x = 0; Q.y = 0; Q.z = Math.sin(w); Q.w = Math.cos(w); cc.copy(col(SHELL[c0.stage.id] ?? '#e0d4c0')).lerp(WHITE, 0.35 * k); put(SP.EGG, 0.13, 1); } }
    if (k > 0.3) { const q = col(pair[1]); c0.engine.lights.flash(x, y + 1.5, z, q, (s.kind === 'lamp' ? 15 : 9) * k * flick, s.kind === 'lamp' ? 10 : 7, 1.6); }
    // the circle one stands in: broken while it waits, whole and filling while somebody stands there, faint when it is over
    const rim = col(RIM[s.kind]), r = Math.max(1.6, s.r); if (!done || s.kind === 'lamp') under.push(PK.CIRCLE, x, y, z, r, rim, WHITE, done ? 0.5 : 1, s.p, now + s.id, 0, done ? 2 : busy ? 1 : 0);
    if (s.kind === 'cursed' && !done) { if (Math.random() < dt * 5) core.wheel(P.wisp, 1, x, z, rnd(0.4, 1.4), 0.3, 0, 1.6, 0.8, 1.6, col('#b07aff'), col('#4a2a7a')); }
    else if (s.kind === 'fountain' && !done) { /* drops go the way the water goes: up */ for (let i = core.sprites.count(7 * dt); i > 0; i--) core.sprites.emit(P.glint, x + rnd(-0.22, 0.22), y + rnd(0.3, 2.3), z + 0.3, 0, 1.9, 0, 0.8, col('#dffaff')); if (Math.random() < dt * 5) core.sprites.emit(P.drop, x + rnd(-0.15, 0.15), y + 2.4, z + 0.1, rnd(-0.6, 0.6), 4.4, rnd(-0.3, 0.3), 1.1); }
    else if (s.kind === 'lamp' && done) { if (Math.random() < dt * 2) core.puff(P.firefly, 1, x, y + 1, z, 0.8, 0.7, 0.4, 0.9, col('#dff4ff'), col('#7ac0ff')); }
    if (busy && Math.random() < dt * 7) { const a = Math.random() * TAU; core.sprites.emit(P.firefly, x + Math.cos(a) * r, y + 0.2, z + Math.sin(a) * r, -Math.cos(a) * r * 0.9, 1.6, -Math.sin(a) * r * 0.9, 1, rim, col(pair[1])); }
  }
  return {
    update(c) {
      const now = c.now, dt = c.dt;
      for (const r of c.state.crates) { if (r.hp <= 0 || !kit.near(r.x, r.z)) continue; const y = core.ground.y(r.x, r.z), t = now - r.hitT, w = t >= 0 && t < 0.4 ? Math.sin(t * 34) * 0.16 * (1 - t / 0.4) : 0, yaw = (r.id * 2.399) % 0.9 - 0.45; yawQ(yaw); mulQ(Q.x, Q.y, Q.z, Q.w, 0, 0, Math.sin(w), Math.cos(w)); things.push(CRATE[r.kind] ?? ST.URN, r.x, y - 0.02, r.z, Q.x, Q.y, Q.z, Q.w, 1, 1, 1, WHITE, WHITE, 1); }
      for (const s of c.state.shrines) shrine(s, now, dt);
      // somebody is down: a circle in his colour that fills while a friend stands in it, and a thin one that runs out
      if (c.state.phase === 'play' && c.state.heroes.some((q) => q.state === 'alive')) for (const h of c.state.heroes) if (h.state === 'down') { const x = kit.hx(h), z = kit.hz(h), y = core.ground.y(x, z), cc = col(SEAT[h.color % 4]), help = h.reviveP > 0.001; under.push(PK.CIRCLE, x, y, z, 2.4, cc, WHITE, 1, h.reviveP, now * (h.downT < 5 ? 2 : 1), 0, help ? 1 : 0); flats.push(FK.COLUMN, FO.STANDING, x, y + 0.3, z, 0, 0.5, 2.6, cc, cc, 0.4, 1, 0, 1.4, 1); if (help && Math.random() < dt * 14) core.wheel(P.firefly, 1, x, z, 2.2, 0.2, -2, 1.4, 1, 1, cc, WHITE); }
      // a place to be held (siege): the circle fills while somebody stands in it, and a pennant of light says where from afar
      const spot = c.state.spot; if (spot && kit.near(spot.x, spot.z, 6)) { const y = core.ground.y(spot.x, spot.z), held = spot.p > (p01.get(-1) ?? 0) + 1e-6; if (dt > 0) p01.set(-1, spot.p); stand = Math.max(0, held ? 0.25 : stand - dt); under.push(PK.CIRCLE, spot.x, y, spot.z, spot.r, col('#ffd45a'), WHITE, 1, spot.p, now, 0, 1); under.push(PK.HALO, spot.x, y, spot.z, spot.r * (0.35 + 0.65 * (now * 0.45 % 1)), col('#ffd45a'), WHITE, (stand > 0 ? 0.7 : 0.35) * (1 - now * 0.45 % 1), 1, now, 0); flats.push(FK.COLUMN, FO.STANDING, spot.x, y + 0.1, spot.z, 0, 0.7, 4.2, col('#fff0c0'), col('#ffb93c'), stand > 0 ? 0.35 : 0.75, 1, 0, 1.2, 1); if (stand > 0 && Math.random() < dt * 10) core.wheel(P.firefly, 1, spot.x, spot.z, spot.r * 0.95, 0.2, -1.2, 1.2, 0.6, 0.9, col('#ffe9a8'), col('#ffb03a')); } else if (!spot) p01.delete(-1);
      // the chest opens where it stood
      const s = c.state.chest; if (s) { if (!open || open.sx !== s.x || open.sz !== s.z || open.gone > 0) { const by = kit.hero(s.by); let z = s.z; if (by && (by.x - s.x) ** 2 + (by.z - s.z) ** 2 < 1.4) z -= 1.35; /* behind the one who opens it, not under him */ open = { x: s.x, z, sx: s.x, sz: s.z, n: Math.max(1, s.prizes.length), gold: s.prizes.length >= 3, t: 0, gone: 0 }; } } else if (open && open.gone === 0) open.gone = 0.001;
      if (open) {
        const o = open, was = o.t; o.t += dt; if (o.gone > 0) { o.gone += dt; if (o.gone > 0.45) { open = null; return; } } const { x, z } = o, y = core.ground.y(x, z), rich = o.gold, k = (rich ? 1.12 : 0.95) * (1 - smoothstep(0.1, 0.45, o.gone)), shiver = o.t < 0.55 ? Math.sin(o.t * 70) * 0.05 * o.t / 0.55 : 0, up = clamp((o.t - 0.55) / 0.16, 0, 1), a = -(1.95 * up + 0.22 * Math.sin(Math.min(1, Math.max(0, o.t - 0.71) * 3) * Math.PI)), wood = rich ? CHEST.gold : CHEST.wood, band = rich ? CHEST.goldBand : CHEST.band, yaw = 0.32 + shiver, sq = 1 + (o.t < 0.55 ? -0.1 * o.t / 0.55 : 0.14 * Math.exp(-(o.t - 0.55) * 9) * Math.cos((o.t - 0.55) * 26)); if (k < 0.02) return;
        yawQ(yaw); const qy = Q.y, qw = Q.w; things.push(ST.CHEST, x, y, z, 0, qy, 0, qw, k, k * sq, k, wood, band, 1.4); mulQ(0, qy, 0, qw, Math.sin(a / 2), 0, 0, Math.cos(a / 2)); things.push(ST.LID, x - Math.sin(yaw) * 0.43 * k, y + 0.64 * k * sq, z - Math.cos(yaw) * 0.43 * k, Q.x, Q.y, Q.z, Q.w, k, k, k, wood, band, 1.4); if (rich) things.push(ST.DRAGON, x - Math.sin(yaw) * 0.43 * k, y + 0.64 * k * sq, z - Math.cos(yaw) * 0.43 * k, Q.x, Q.y, Q.z, Q.w, k, k, k, CHEST.dragon, WHITE, 1.4); under.push(PK.FIND, x, y, z, 1.6, CHEST.light, WHITE, 1, 0, o.t * 2, 0);
        if (was < 0.55 && o.t >= 0.55) { const n = o.n; core.flash(x, y + 1.2, z, '#ffe2a0', 14 + n * 5, 9, 0.7); core.toss(T.coin, 8 + n * 5, x, y + 0.7, z, 2.6, 7.5, col(BRASS), col(BRASS), 1.5); core.puff(P.foil, 8 + n * 4, x, y + 0.8, z, 2.6, 6, 0.3, 1.3); core.sprites.emit(P.rays, x, y + 1, z, 0, 0, 0, 2 + n * 0.3, CHEST.light, null, 0, 1.5); kit.ring(x, z, 3 + n * 0.8, col('#ffd45a'), 0.6, WHITE, 1); groundWave(core, x, z, 1.8, core.dust, 0.6); kit.bump(x, z, 0.2 + n * 0.06); if (n >= 5) { kit.flat(FK.NOVA, FO.LYING, x, y + 0.5, z, 0, 7, 7, WHITE, col('#ffc93c'), 0.8); core.puff(P.petal, 16, x, y + 2, z, 3, 5, 0.6, 1.3); } }
        if (up > 0) { const n = o.n, on = up * (1 - smoothstep(0, 0.4, o.gone)); for (let i = 0; i < n; i++) { const j = i - (n - 1) / 2, late = clamp((o.t - 0.55 - Math.abs(j) * 0.14) * 3, 0, 1); flats.push(FK.COLUMN, FO.STANDING, x + j * 0.16, y + 0.6 * k, z - 0.1 - Math.abs(j) * 0.05, j * 0.36, 0.46, 2.9 - Math.abs(j) * 0.25, j === 0 ? CHEST.light : col(['#ffd98a', '#9fe0ff', '#ffb0d0', '#c8ffb0', '#d8b8ff'][i % 5]), CHEST.rich, 0.7 * on, late, i * 0.3, 1.9, 1); } if (Math.random() < dt * 12) core.wheel(P.glint, 1, x, z, rnd(0.2, 1), 1, 0.2, 2.2, 0.4, 0.8); }
      }
    },
    onEvent(e, c) {
      if (e.e === 'crate' && kit.near(e.x, e.z, 2)) breakCrate(kit, e.kind, e.x, e.z);
      else if (e.e === 'shrine') { const s = c.state.shrines.find((q) => q.id === e.id); if (!s || !kit.near(s.x, s.z, 5)) return; const y = core.ground.y(s.x, s.z), rim = col(RIM[s.kind]), r = Math.max(2, s.r);
        if (e.what === 'start') kit.ring(s.x, s.z, r * 1.15, rim, 0.45, WHITE);
        else if (e.what === 'lost') core.puff(P.wisp, 5, s.x, y + 2, s.z, 0.8, 1, 0.3, 1.8);
        else if (s.kind === 'cursed') { kit.ring(s.x, s.z, 8, col('#a45aff'), 0.7, WHITE, 1); core.sprites.emit(P.crit, s.x, y + 1.1, s.z, 0, 0, 0, 2.2, col('#f0d8ff'), col('#7a2ad8')); core.wheel(P.wisp, 12, s.x, s.z, 1, 0.5, 3, 2.4, 2, 2.4, col('#b07aff'), col('#4a2a7a')); core.toss(T.ice, 8, s.x, y + 1.1, s.z, 3, 6, col('#b07aff'), col('#4a2a7a'), 1.3); core.flash(s.x, y + 2, s.z, '#b46aff', 20, 11, 0.6); kit.bump(s.x, s.z, 0.35); }
        else if (s.kind === 'fountain') { kit.ring(s.x, s.z, 5, col('#9fecff'), 0.6, WHITE, 1); core.puff(P.drop, 22, s.x, y + 1.2, s.z, 3, 6, 0.4, 1.6); core.sprites.emit(P.crown, s.x, y + 1, s.z, 0, 0.2, 0, 3.4); }
        else { const warm = s.kind === 'lamp'; kit.flat(FK.NOVA, FO.LYING, s.x, y + 0.4, s.z, 0, r * 1.9, r * 1.9, WHITE, rim, 0.85); kit.ring(s.x, s.z, r * 2.4, rim, 0.8, WHITE, 1, 0.08); core.sprites.emit(P.rays, s.x, y + 1.3, s.z, 0, 0, 0, 2.6, warm ? col('#bfe8ff') : rim, null, 0, 1.6); if (warm) { const b = kit.flat(FK.COLUMN, FO.STANDING, s.x, y + 0.6, s.z, 0, 0.7, 6, WHITE, col('#8fd4ff'), 1.1, 1.5, 1); b.a = 0.8; } core.puff(warm ? P.firefly : P.foil, 16, s.x, y + 1.4, s.z, 2.4, 2.6, 0.4, 1.3, warm ? col('#eaf8ff') : null, warm ? col('#6ab4ff') : null); core.flash(s.x, y + 2, s.z, warm ? '#bfe4ff' : '#ffd08a', 30, 14, 0.9); kit.bump(s.x, s.z, 0.18); } }
    },
  };
};
