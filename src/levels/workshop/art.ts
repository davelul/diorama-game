/**
 * 12 · The Workshop — the desk itself, at 1:1, by the light of the lamp everybody has been guarding.
 *   land.ts where things stand · gates.ts where they come from · print.ts canvases, type, printed materials · rules.ts roads that measure · mat.ts · books.ts · moths.ts
 *   desk.ts desk top, drawers, window, shelf, cat · lamp.ts the Lamp and number thirteen · props.ts everything else · hours.ts the light
 */
import * as THREE from 'three';
import { Batch } from '@/kit';
import { U } from '@/render/shared';
import type { ArtBuilder } from '../types';
import { atlas, closedBooks, Foil, Leaves } from './books';
import { FLOOR, desk, room } from './desk';
import { gateObjects, gates as placed } from './gates';
import { HOURS } from './hours';
import { lamp, thirteenth } from './lamp';
import { height } from './land';
import { cuttingMat } from './mat';
import { bin, fontsReady } from './print';
import { Sheet } from './labels';
import { coffeeTop, escaped, flame, glue, pigment, specimens, spectacles, steam, tug } from './pieces';
import { props } from './props';
import { foldingRule, maskingTape, steelRuler, tailorsTape, wedge } from './rules';

export const buildArt: ArtBuilder = async (ctx) => {
  const { engine, rng } = ctx; await fontsReady(); const group = new THREE.Group(); group.name = 'workshop'; const b = new Batch({ seed: 'workshop', ground: height }); const breathe = (): Promise<void> => new Promise((r) => setTimeout(r));
  desk(group, b); const view = room(ctx, group); cuttingMat(ctx, group); await breathe();
  const leaves = new Leaves(), foil = new Foil(); atlas(ctx, group, b, leaves); await breathe(); closedBooks(ctx, group, b, leaves, foil); group.add(leaves.mesh(), foil.mesh());
  const tape = tailorsTape(ctx, group, b); steelRuler(group, b); foldingRule(group, b); wedge(b); maskingTape(group, rng.fork('mask')); await breathe();
  const rig = lamp(ctx, group, b); thirteenth(b); const hi = ctx.quality.name === 'high' || ctx.quality.name === 'ultra', sheet = new Sheet(hi ? 3072 : 2048, hi ? 1.2 : 0.8), places = props(b, sheet, rng.fork('props')); await breathe();
  const moths = specimens(ctx, group, b, sheet), tubeOf = glue(ctx, group, b), fire = flame(ctx, group, places.flame), moth = escaped(group); spectacles(group, b); pigment(ctx, group, b); gateObjects(b, sheet); steam(ctx, group, places.steam); coffeeTop(group); tug(b); group.add(sheet.mesh('labels')); await breathe();
  const built = b.build(); group.add(built.group); built.install(engine); const pull = built.nodes.tug, home = pull.position.clone(), moving = [moths, tubeOf, fire, moth]; tubeOf.puddle(0.35, 0);
  const gates = placed(engine, ctx.def); group.add(gates.group); const mine = [...bin]; bin.clear(); let key = false;
  return {
    group, gates, atmosphere: HOURS, wind: { dir: 200, strength: 0.05, gust: 0.1 },
    update(dt, t, day, night) {
      engine.backdrop.setFootprint(1, 1, 1, FLOOR, 40, 1); built.update(dt, t, night); view.update(dt, t, day, night); rig.update(t, night); moth.night = night; for (const m of moving) m.update(dt, t);
      const k = U.uSunDir.value.x > 0.1; // the lamp cannot stand in its own light
      if (k !== key) { key = k; rig.asKey(k); }
    },
    onMech(i, phase, p) {
      if (i === 0) { if (phase === 'warn') { tubeOf.squeeze(p); tubeOf.puddle(0.35, 0.2 * p); } else if (phase === 'active') { tubeOf.squeeze(p < 0.75 ? 1 : (1 - p) * 4); tubeOf.puddle(1, p < 0.86 ? 1 : 0.4); } else { tubeOf.squeeze(0); tubeOf.puddle(0.35, 0); } return; }
      const k = phase === 'warn' ? p : phase === 'active' ? Math.max(0, 1 - p * 3) : 0; pull.position.set(home.x - 0.75 * k, home.y + 0.25 * k, home.z - 0.35 * k); // a tug toward the button
      if (phase === 'active') tape.wave.set(tape.length - 2 - p * 46, 1.5 * Math.min(1, p * 12) * (1 - p * 0.55), 2.6, 0); else tape.wave.y = 0;
    },
    onLamp(hp, age) { rig.health(hp, age); },
    dispose() { built.dispose(); group.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined; if (m?.isShaderMaterial) m.dispose(); }); for (const x of mine) x.dispose(); },
    beauty: [
      { pos: [12.5, 18, 49], look: [-3.4, 6.4, -12], fov: 35, day: 0.62, aperture: 0.3, focus: 60 },          // the whole evening: window, cat, lamp, and the table everything has come from
      { pos: [-14.6, 4.4, 3.6], look: [-22.4, 5.2, -21], fov: 44, day: 0.56, focus: 22, aperture: 0.12 },       // the first page, and the one who sleeps through it
      { pos: [6.8, 3.2, -5.2], look: [14.2, 2.0, -14.8], fov: 30, day: 0.6, aperture: 0.3 },                 // number thirteen, unfinished
    ],
  };
};
