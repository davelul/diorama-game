/**
 * Building plots: crafted foundations, the coins poured onto them, their light, and the study of what might be built (ghost + range).
 * HUD hooks: `setPlotPreview(p | null, who?)`, `plotUi.hover`. Cost: 1 draw + 1 shadow for all foundations, 1 + 1 for coins, 1 for all rings, 2–4 for a ghost.
 */
import * as THREE from 'three';
import { smooth } from '@/core/math';
import { patchMaterial } from '@/render/patch';
import { U } from '@/render/shared';
import { HIGH_BONUS, TOWERS, towerCost, towerStats } from '@/content/towers';
import type { Branch, Tower } from '@/sim/types';
import type { ViewCtx, ViewSystem } from './types';
import { BASE_PATH, BASE_STD, plotUi, plotYaw, variantOf, type PlotPreview } from './towers/index';
import { Ghost } from './towers/ghost';
import { foundations, SILL_X, SILL_Z } from './plots/foundation';
import { Rings } from './plots/rings';

export { plotUi, setPlotPreview, type PlotPreview } from './towers/ui';

const COINS = 32, GOLD = new THREE.Color('#ffc561'), CREAM = new THREE.Color('#ffe9b8'), OLD = new THREE.Color('#b9a98a'), ROSE = new THREE.Color('#ff9fb0');
const damp = (a: number, b: number, k: number, dt: number): number => a + (b - a) * (1 - Math.exp(-k * dt));

export function createPlots(ctx: ViewCtx): ViewSystem {
  const scene = ctx.engine.scene, defs = ctx.def.plots, yaws = defs.map((_, i) => plotYaw(ctx, i)), ys = defs.map((p) => ctx.y(p.x, p.z)); ctx.vfx.init(ctx);
  const base = foundations(ctx.def, ctx.y, (i) => yaws[i]); if (defs.length) scene.add(base.root); const rings = new Rings(scene), ghosts = [new Ghost(), new Ghost()]; for (const g of ghosts) scene.add(g.group);
  const cg = new THREE.LatheGeometry([[0, 0], [0.105, 0], [0.118, 0.008], [0.118, 0.034], [0.108, 0.042], [0.094, 0.042], [0.088, 0.034], [0, 0.034]].map(([x, y]) => new THREE.Vector2(x, y)), 14), cm = patchMaterial(new THREE.MeshStandardMaterial({ color: '#ffcf70', metalness: 0.74, roughness: 0.3 }));
  const coins = new THREE.InstancedMesh(cg, cm, COINS * 12); coins.castShadow = coins.receiveShadow = true; coins.frustumCulled = false; coins.count = 0; scene.add(coins);
  const study = [true, true], st = defs.map((_, i) => ({ glow: 0, wake: 0, sel: 0, k: 0, sink: 0, spin: i * 1.7, done: -9, ages: new Float32Array(COINS), any: false })), rg = [{ key: '', t: 0 }, { key: '', t: 0 }];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s3 = new THREE.Vector3();
  const reach = (i: number, type: Tower['type'], level: number, branch: Branch): number => towerStats(type, level, branch).range * (defs[i].bonus === 'high' ? 1 + HIGH_BONUS : 1);
  return {
    update(c) {
      const S = c.state, dt = c.dt, night = c.engine.night, tw = new Map<number, Tower>(); for (const t of S.towers) tw.set(t.plot, t); let nc = 0; const want: (PlotPreview | null)[] = [plotUi.preview, plotUi.preview2];
      study[0] = study[1] = true; const near = (i: number): number => { let v = 0; S.heroes.forEach((h, k) => { if (h.nearPlot === i) v = Math.max(v, c.localSlots.includes(k) ? 1 : 0.45); }); return v; };
      // pouring without the dial open: show what the coins are becoming
      c.localSlots.forEach((slot, w) => { const h = S.heroes[slot]; if (w > 1 || want[w] || !h || h.nearPlot < 0) return; const o = S.plots[h.nearPlot]; if (o?.want && o.poured > 0) { const t = tw.get(h.nearPlot); study[w] = !t; want[w] = { plot: h.nearPlot, tower: o.want, level: t ? t.level + 1 : 1, branch: o.branch }; } });
      // an empty plot rests until a hero of this screen comes close: 3 m, or from a little further off with the money to build
      let least = Infinity, leastPath = Infinity; for (const id of S.unlocked) { const c0 = towerCost(S, id); if (TOWERS[id].plot === 'path') leastPath = Math.min(leastPath, c0); else least = Math.min(least, c0); }
      const wakeOf = (i: number): number => { const d = defs[i], rich = S.gold >= (d.kind === 'path' ? leastPath : least), R = rich ? 4.6 : 3; let v = 0; for (const s of c.localSlots) { const h = S.heroes[s]; if (!h) continue; const x = h.px + (h.x - h.px) * c.alpha, z = h.pz + (h.z - h.pz) * c.alpha; v = Math.max(v, 1 - smooth(R - 0.6, R + 0.9, Math.hypot(x - d.x, z - d.z))); } return v; };
      for (let i = 0; i < defs.length; i++) {
        const d = defs[i], o = S.plots[i], v = st[i], t = tw.get(i), n = near(i), hov = plotUi.hover === i ? 0.7 : 0, pv = want[0]?.plot === i || want[1]?.plot === i ? 1 : 0, y = ys[i], path = d.kind === 'path', k = o && o.cost > 0 ? Math.min(1, o.poured / o.cost) : 0;
        v.glow = damp(v.glow, Math.max(n, hov, pv), 10, dt); { const w = Math.max(wakeOf(i), pv, hov, k > 0 ? 1 : 0); v.wake = damp(v.wake, w, w > v.wake ? 5 : 2, dt); } v.sel = damp(v.sel, k > 0 || (n > 0.9 && !!o?.want && o.cost > 0) ? 1 : 0, 9, dt); v.k = k < v.k - 0.02 ? k : damp(v.k, k, 18, dt); v.sink = damp(v.sink, t ? 1 : 0, 8, dt); v.spin += dt * (0.15 + v.glow * 1.1);
        const mk = base.j('m' + i); mk.y = -v.sink * 0.14 + v.glow * (1 - v.sink) * (path ? 0.03 : 0.07) * (1 + 0.25 * Math.sin(c.engine.time * 3 + i)); mk.ry = v.spin; if (d.bonus === 'high') base.j('flag' + i).ry = Math.atan2(-U.uWind.value.y, U.uWind.value.x) - yaws[i] + Math.sin(c.engine.time * 0.7 + i) * 0.22;
        // light
        const idle = t ? 0 : 0.05 + (0.15 + 0.1 * Math.sin(c.engine.time * 1.4 + i * 2.1)) * v.wake + night * 0.14, al = Math.max(idle, v.glow * (t ? 0.6 : 0.95)), live = v.glow;
        if (path) rings.sill(d.x, y, d.z, SILL_X + 0.24, SILL_Z + 0.1, yaws[i], GOLD, al * 0.85, v.k, v.sel, live); else rings.round(d.x, y, d.z, 1.56, GOLD, al, v.k, v.sel, live); if (!t && v.glow > 0.02) rings.spot(d.x, y, d.z, path ? 0.9 : 1.4, CREAM, v.glow * 0.5);
        // coins: 16 little stacks, two high
        const on = Math.ceil(k * COINS - 1e-4); if (on || v.any) { v.any = false; for (let j = 0; j < COINS; j++) {
          let a = v.ages[j]; if (j < on) a = Math.min(1, a + dt * 4.5); else a = Math.max(0, a - dt * 3.4); v.ages[j] = a; if (a <= 0) continue; v.any = true; if (nc >= coins.instanceMatrix.count) continue;
          const stack = j >> 1, h = j & 1, jit = Math.sin(j * 12.9 + i) * 0.5, gone = j >= on, fall = gone ? 0 : (1 - a) * (1 - a) * 1.5; let lx: number, lz: number, ly: number;
          if (path) { lx = -SILL_X + 0.22 + (stack / 15) * (2 * SILL_X - 0.44); lz = (SILL_Z - 0.2) * (stack % 2 ? 1 : -1); ly = 0.04; } else { const A = Math.PI - ((stack + 0.5) / 16) * Math.PI * 2; lx = Math.sin(A) * 1.4; lz = Math.cos(A) * 1.4; ly = 0.165; }
          lx += jit * 0.03; lz += Math.cos(j * 7.7) * 0.015; const yw = path ? yaws[i] : 0, cs = Math.cos(yw), sn = Math.sin(yw); p.set(d.x + lx * cs + lz * sn, y + ly + h * 0.044 + fall, d.z - lx * sn + lz * cs); const sc = Math.min(1, a * 3); m.compose(p, q.setFromEuler(e.set(gone ? 0 : (1 - a) * 5, jit * 6, gone ? 0 : (1 - a) * 3)), s3.setScalar(sc)); coins.setMatrixAt(nc++, m);
        } }
        if (t && !pv && (n > 0.9 || hov) && t.range > 0 && t.type !== 'pins') rings.range(d.x, y, d.z, t.range, CREAM, 0.42 * Math.max(v.glow, hov), 1, 0.8);
      }
      // what is being considered
      want.forEach((w, k) => {
        const g = ghosts[k], r = rg[k]; if (!w || !defs[w.plot]) { g.clear(); r.key = ''; return; } const d = defs[w.plot], t = tw.get(w.plot), lvl = Math.min(4, Math.max(1, w.level ?? (t ? t.level + 1 : 1))), br: Branch = lvl > 3 ? w.branch || 'a' : '', key = `${w.plot}${w.tower}${lvl}${br}`; if (r.key !== key) { r.key = key; r.t = 0; } r.t += dt;
        if (!study[k]) g.clear(); else { g.strength = t ? 0.7 : 1; g.show(w.tower, variantOf(lvl, br), d.x, ys[w.plot] + (d.kind === 'path' ? BASE_PATH : BASE_STD), d.z, yaws[w.plot], !!t); g.progress = st[w.plot].k; g.update(dt, c.engine.time, night); }
        const R = reach(w.plot, w.tower, lvl, br), u = Math.min(1, r.t * 3.2), grow = 1 - Math.pow(1 - u, 3) * 0.45 + Math.sin(u * Math.PI) * 0.03; if (R > 0 && w.tower !== 'pins') { rings.range(d.x, ys[w.plot], d.z, R, GOLD, Math.min(1, r.t * 6), grow); if (t && Math.abs(t.range - R) > 0.2) rings.range(d.x, ys[w.plot], d.z, t.range, OLD, 0.4, 1, 0.7); }
        if (w.tower === 'musicbox' && R > 0) for (const o of S.towers) if (o.plot !== w.plot && Math.hypot(o.x - d.x, o.z - d.z) < R) { const od = defs[o.plot]; if (od.kind === 'std') rings.round(o.x, ys[o.plot], o.z, 1.56, ROSE, 0.9, 0, 0, 1); }
      });
      base.update(); st.forEach((v, i) => { const r = 1 - v.wake; base.tag('base' + i, r); base.tag('m' + i, r); }); coins.count = nc; coins.instanceMatrix.needsUpdate = nc > 0; rings.flush();
    },
    warm() { ghosts[0].show(ctx.state.unlocked[0] ?? 'watch', 1, 0, -60, 0, 0); return []; },   // cleared by the next update
    dispose() { base.dispose(); base.d.solid.dispose(); coins.removeFromParent(); coins.dispose(); cg.dispose(); cm.dispose(); rings.dispose(); for (const g of ghosts) { g.dispose(); g.group.removeFromParent(); } plotUi.preview = plotUi.preview2 = null; plotUi.hover = -1; },
  };
}
