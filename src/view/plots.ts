/**
 * Building plots: the sites, the coins poured onto them, their lines, and the cut-out of what might be built (ghost + range). Also the ground round the Lamp: how far it reaches (its gauge: towers/lamp.ts).
 * HUD hooks: `setPlotPreview(p | null, who?)`, `plotUi.hover`. Cost: 1 draw + 1 shadow for all sites, 1 + 1 for coins (only while pouring), 1 for all lines, 2–4 for a ghost.
 */
import * as THREE from 'three';
import { smooth } from '@/core/math';
import { U } from '@/render/shared';
import { LAMP_STEPS } from '@/content/lamp';
import { HIGH_BONUS, priceOf, TOWERS, towerStats } from '@/content/towers';
import type { Branch, Tower } from '@/sim/types';
import type { ViewCtx, ViewSystem } from './types';
import { BASE_PATH, BASE_STD, plotUi, plotYaw, variantOf, type PlotPreview } from './towers/index';
import { Ghost } from './towers/ghost';
import { foundations, SILL_X, SILL_Z } from './plots/foundation';
import { Rings } from './plots/rings';
import { trinket } from './plots/coins';
import { uberMaterial } from './towers/paint';
import { holds } from '@/content/hand';

export { plotUi, setPlotPreview, type PlotPreview } from './towers/ui';

const COINS = 24, COIN_R = 0.155, COIN_H = 0.055, GOLD = new THREE.Color('#ffcf4a'), CREAM = new THREE.Color('#fff3d0'), OLD = new THREE.Color('#d8cdb4'), ROSE = new THREE.Color('#ff8fb8'), SUN = new THREE.Color('#ffd45a');
const damp = (a: number, b: number, k: number, dt: number): number => a + (b - a) * (1 - Math.exp(-k * dt));

export function createPlots(ctx: ViewCtx): ViewSystem {
  const scene = ctx.engine.scene, defs = ctx.def.plots, yaws = defs.map((_, i) => plotYaw(ctx, i)), ys = defs.map((p) => ctx.y(p.x, p.z)), yawTo = ctx.def.camera.yaw * (Math.PI / 180); ctx.vfx.init(ctx);
  const base = foundations(ctx.def, ctx.y, (i) => yaws[i]); if (defs.length) scene.add(base.root); const rings = new Rings(scene), ghosts = [new Ghost(), new Ghost()]; for (const g of ghosts) scene.add(g.group);
  const coins = new THREE.InstancedMesh(trinket('coin'), uberMaterial(), COINS * 8); coins.castShadow = coins.receiveShadow = true; coins.frustumCulled = false; coins.count = 0; scene.add(coins);
  const study = [true, true], st = defs.map(() => ({ glow: 0, wake: 0, sel: 0, k: 0, sink: 0, ages: new Float32Array(COINS), any: false })), rg = [{ key: '', t: 0 }, { key: '', t: 0 }], lp = { glow: 0, r: 0 };
  const tw = new Map<number, Tower>(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s3 = new THREE.Vector3();
  const reach = (i: number, type: Tower['type'], level: number, branch: Branch): number => towerStats(type, level, branch).range * (defs[i].bonus === 'high' ? 1 + HIGH_BONUS : 1);
  return {
    update(c) {
      const S = c.state, dt = c.dt, night = c.engine.night; tw.clear(); for (const t of S.towers) tw.set(t.plot, t); let nc = 0; const want: (PlotPreview | null)[] = [plotUi.preview, plotUi.preview2];
      study[0] = study[1] = true; const near = (i: number): number => { let v = 0; S.heroes.forEach((h, k) => { if (h.nearPlot === i) v = Math.max(v, c.localSlots.includes(k) ? 1 : 0.45); }); return v; };
      // pouring without the dial open: show what the coins are becoming
      c.localSlots.forEach((slot, w) => { const h = S.heroes[slot]; if (w > 1 || want[w] || !h || h.nearPlot < 0) return; const o = S.plots[h.nearPlot]; if (o?.want && o.poured > 0) { const t = tw.get(h.nearPlot); study[w] = !t; want[w] = { plot: h.nearPlot, tower: o.want, level: t ? t.level + 1 : 1, branch: o.branch }; } });
      // an empty plot rests until a hero of this screen comes close: 3 m, or from a little further off with the money to build
      let least = Infinity, leastPath = Infinity; const me = c.localSlots[0] ?? 0, hand = S.heroes[me]?.hand ?? 0; for (const id of S.unlocked) { if (!holds(hand, id)) continue; const c0 = priceOf(S, me, id, 1, ''); if (TOWERS[id].plot === 'path') leastPath = Math.min(leastPath, c0); else least = Math.min(least, c0); }
      const wakeOf = (i: number): number => { const d = defs[i], rich = S.gold >= (d.kind === 'path' ? leastPath : least), R = rich ? 4.6 : 3; let v = 0; for (const s of c.localSlots) { const h = S.heroes[s]; if (!h) continue; const x = h.px + (h.x - h.px) * c.alpha, z = h.pz + (h.z - h.pz) * c.alpha; v = Math.max(v, 1 - smooth(R - 0.6, R + 0.9, Math.hypot(x - d.x, z - d.z))); } return v; };
      for (let i = 0; i < defs.length; i++) {
        const d = defs[i], o = S.plots[i], v = st[i], t = tw.get(i), n = near(i), hov = plotUi.hover === i ? 0.7 : 0, pv = want[0]?.plot === i || want[1]?.plot === i ? 1 : 0, y = ys[i], path = d.kind === 'path', k = o && o.cost > 0 ? Math.min(1, o.poured / o.cost) : 0;
        v.glow = damp(v.glow, Math.max(n, hov, pv), 10, dt); { const w = Math.max(wakeOf(i), pv, hov, k > 0 ? 1 : 0); v.wake = damp(v.wake, w, w > v.wake ? 5 : 2, dt); } v.sel = damp(v.sel, k > 0 || (n > 0.9 && !!o?.want && o.cost > 0) ? 1 : 0, 9, dt); v.k = k < v.k - 0.02 ? k : damp(v.k, k, 18, dt); v.sink = damp(v.sink, t || pv || k > 0 ? 1 : 0, 11, dt); /* the plus makes way for what is coming */
        const mk = base.j('m' + i); const up = v.wake * (1 - v.sink), bob = Math.sin(c.engine.time * 2.6 + i * 1.7); mk.y = -v.sink * 0.3 + up * ((path ? 0.42 : 0.62) + 0.07 * bob) + v.glow * up * 0.16; mk.rx = up * (1.05 + 0.06 * bob); mk.ry = (path ? 0 : yawTo - yaws[i]) * up + 0.32 * Math.sin(c.engine.time * 1.1 + i) * up; mk.s = (1 + 0.16 * v.glow) * Math.max(0.001, 1 - v.sink); if (d.bonus === 'high') base.j('flag' + i).ry = Math.atan2(-U.uWind.value.y, U.uWind.value.x) - yaws[i] + Math.sin(c.engine.time * 0.7 + i) * 0.22;
        // light
        const idle = t ? 0 : 0.16 + 0.5 * v.wake + night * 0.12, al = Math.max(idle, v.glow * (t ? 0.7 : 1)), live = v.glow;
        if (path) rings.sill(d.x, y, d.z, SILL_X + 0.3, SILL_Z + 0.12, yaws[i], t ? CREAM : GOLD, al, v.k, v.sel, live); else rings.round(d.x, y, d.z, 1.58, t ? CREAM : GOLD, al, v.k, v.sel, live);
        // coins: 12 little stacks, two high
        const on = Math.ceil(k * COINS - 1e-4); if (on || v.any) { v.any = false; for (let j = 0; j < COINS; j++) {
          let a = v.ages[j]; if (j < on) a = Math.min(1, a + dt * 4.5); else a = Math.max(0, a - dt * 3.4); v.ages[j] = a; if (a <= 0) continue; v.any = true; if (nc >= coins.instanceMatrix.count) continue;
          const stack = j >> 1, h = j & 1, jit = Math.sin(j * 12.9 + i) * 0.5, gone = j >= on, fall = gone ? 0 : (1 - a) * (1 - a) * 1.5; let lx: number, lz: number, ly: number;
          if (path) { lx = -SILL_X + 0.42 + (stack / 11) * (2 * SILL_X - 0.84); lz = (SILL_Z - 0.2) * (stack % 2 ? 1 : -1); ly = 0.09 + COIN_H * 0.5; } else { const A = Math.PI - ((stack + 0.5) / 12) * Math.PI * 2; lx = Math.sin(A) * 1.38; lz = Math.cos(A) * 1.38; ly = 0.175 + COIN_H * 0.5; }
          lx += jit * 0.03; lz += Math.cos(j * 7.7) * 0.015; const yw = path ? yaws[i] : 0, cs = Math.cos(yw), sn = Math.sin(yw); p.set(d.x + lx * cs + lz * sn, y + ly + h * COIN_H + fall, d.z - lx * sn + lz * cs); const sc = Math.min(1, a * 3) * COIN_R; m.compose(p, q.setFromEuler(e.set(-Math.PI / 2 + (gone ? 0 : (1 - a) * 5), 0, jit * 6 + (gone ? 0 : (1 - a) * 3))), s3.setScalar(sc)); coins.setMatrixAt(nc++, m);
        } }
        if (t && !pv && (n > 0.9 || hov) && t.range > 0 && t.type !== 'pins') rings.range(d.x, y, d.z, t.range, CREAM, 0.42 * Math.max(v.glow, hov), 1, 0.8);
      }
      // what is being considered
      want.forEach((w, k) => {
        const g = ghosts[k], r = rg[k]; if (!w || !defs[w.plot]) { g.clear(); r.key = ''; return; } const d = defs[w.plot], t = tw.get(w.plot), lvl = Math.min(4, Math.max(1, w.level ?? (t ? t.level + 1 : 1))), br: Branch = lvl > 3 ? w.branch || 'a' : '', key = `${w.plot}${w.tower}${lvl}${br}`; if (r.key !== key) { r.key = key; r.t = 0; } r.t += dt;
        if (!study[k]) g.clear(); else { g.strength = t ? 0.7 : 1; g.show(w.tower, variantOf(lvl, br), d.x, ys[w.plot] + (d.kind === 'path' ? BASE_PATH : BASE_STD), d.z, yaws[w.plot], !!t); g.progress = st[w.plot].k; g.update(dt, c.engine.time, night); }
        const R = reach(w.plot, w.tower, lvl, br), u = Math.min(1, r.t * 3.2), grow = 1 - Math.pow(1 - u, 3) * 0.45 + Math.sin(u * Math.PI) * 0.03; if (R > 0 && w.tower !== 'pins') { rings.range(d.x, ys[w.plot], d.z, R, GOLD, Math.min(1, r.t * 6), grow); if (t && Math.abs(t.range - R) > 0.2) rings.range(d.x, ys[w.plot], d.z, t.range, OLD, 0.4, 1, 0.7); }
        if (w.tower === 'musicbox' && R > 0) for (const o of S.towers) if (o.plot !== w.plot && Math.hypot(o.x - d.x, o.z - d.z) < R) { const od = defs[o.plot]; if (od.kind === 'std') rings.round(o.x, ys[o.plot], o.z, 1.58, ROSE, 1, 0, 0, 1); }
      });
      { // the Lamp: how far its light reaches, how far it will after the next step, and the coins poured in
        const L = S.lamp, l = c.def.lamp; if (L && l) { const y0 = c.y(l.x, l.z), nl = c.localSlots.some((q) => S.heroes[q]?.nearLamp) && L.cost > 0, step = LAMP_STEPS[L.level], k = L.cost > 0 ? Math.min(1, L.poured / L.cost) : 0; lp.glow = damp(lp.glow, nl ? 1 : k > 0 ? 0.4 : 0, 9, dt); lp.r = damp(lp.r, L.r, 3, dt);
          if (lp.r > 0.5) rings.light(l.x, y0, l.z, lp.r, SUN, 0.7); if (lp.glow > 0.02) { rings.round(l.x, y0, l.z, 2.3, GOLD, lp.glow, 0, 0, 1); if (step && step.r > L.r && nl) rings.range(l.x, y0, l.z, step.r, GOLD, 0.8 * lp.glow, 1, 0.8); } }
      }
      base.update(); st.forEach((v, i) => { const r = 1 - v.wake; base.tag('base' + i, r); base.tag('m' + i, r); }); coins.count = nc; coins.visible = nc > 0; if (nc) { coins.instanceMatrix.clearUpdateRanges(); coins.instanceMatrix.addUpdateRange(0, nc * 16); coins.instanceMatrix.needsUpdate = true; } rings.flush();
    },
    warm() { ghosts[0].show(ctx.state.unlocked[0] ?? 'watch', 1, 0, -60, 0, 0); const w = new THREE.InstancedMesh(trinket('coin'), uberMaterial(), 1); w.castShadow = w.receiveShadow = true; w.setMatrixAt(0, m.identity()); return [w]; },   // cleared by the next update
    dispose() { base.dispose(); base.d.solid.dispose(); coins.removeFromParent(); coins.dispose(); rings.dispose(); for (const g of ghosts) { g.dispose(); g.group.removeFromParent(); } plotUi.preview = plotUi.preview2 = null; plotUi.hover = -1; },
  };
}
