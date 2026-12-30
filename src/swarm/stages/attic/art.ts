/**
 * The Attic. land.ts where things stand · light.ts the night · floor.ts, carpet.ts what one walks on · room.ts the gable wall, the window, the beam of light and where the boards end
 *   furniture.ts, books.ts, toys.ts what was put away · prints.ts everything with a picture on it · train.ts the railway, which is also the trick
 */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { Batch, type Built } from '@/kit';
import { InView, cutGround } from '../kit/cull';
import { Dusk } from '../kit/dusk';
import { height } from './land';
import { NIGHT } from './light';
import { beyond, layFloor } from './floor';
import { Shaft, dark, gable, under } from './room';
import { Prints } from './prints';
import { dolls, gramophone, shelf, table, trunk, wardrobe } from './furniture';
import { books } from './books';
import { bear, blocks, chess, homely, jack, leak, marbles, spools } from './toys';
import { Train } from './train';

export const buildArt: ArtBuilder = async ({ def, engine }) => {
  const group = new THREE.Group(); group.name = 'attic'; const T0 = performance.now(), took: string[] = [], built: Built[] = []; const lap = (s: string): void => { took.push(`${s} ${(performance.now() - T0).toFixed(0)}`); };
  const pr = await Prints.make(); lap('prints'); const floor = layFloor(engine, def), T = floor.terrain, rest = beyond(); group.add(T.group, rest.mesh); lap('floor');
  const batch = (seed: string, fill: (b: Batch) => void, o: { flat?: boolean; ground?: boolean } = {}): void => { const b = new Batch({ seed, ground: o.ground === false ? null : height }); fill(b); const r = b.build(); r.group.name = seed; if (o.flat) r.group.traverse((q) => { q.userData.noContact = true; q.userData.noFit = true; q.castShadow = false; }); group.add(r.group); r.install(engine); built.push(r); lap(seed); };
  batch('gable', (b) => gable(b, pr), { flat: true }); batch('under', under, { flat: true, ground: false });
  batch('wardrobe', (b) => wardrobe(b, pr)); batch('trunk', (b) => { trunk(b, pr); bear(b); }); batch('dolls', dolls); batch('shelf', (b) => { shelf(b, pr); gramophone(b, pr); }); batch('jack', (b) => jack(b, pr)); batch('books', (b) => books(b, pr)); batch('marbles', marbles); batch('table', table); batch('leak', leak); batch('chess', chess); batch('small', (b) => { blocks(b, pr); homely(b, pr); }); batch('spools', spools);
  const train = new Train(engine, pr), pics = pr.build(); group.add(pics.mesh, train.fixed); const dusk = new Dusk(engine).add(group), shaft = new Shaft(floor, engine.quality.name === 'low'); group.add(train.group, shaft.group); lap('train'); T.settle(group); cutGround(T); const seen = new InView().add(group); lap('all'); console.info('[v] attic', took.join(' · '));
  // the living room the other dioramas stand in is two floors down
  const room = engine.backdrop.group, night0 = dark(); group.add(night0); room.visible = false;
  return {
    group, atmosphere: NIGHT, wind: { dir: 20, strength: 0.12, gust: 0.2 },
    update(dt, t, day, night) { room.visible = false; dusk.update(day); floor.update(day); train.update(dt, t, night); for (const b of built) b.update(dt, t, night); seen.update(engine); },
    onEvent(e) { if (e.e === 'arena' && e.what === 'train') train.go(e.dur); else if (e.e === 'tell' && e.id <= -9) train.announce(e.dur); },
    dispose() { room.visible = true; night0.geometry.dispose(); (night0.material as THREE.Material).dispose(); dusk.dispose(); floor.dispose(); rest.dispose(); shaft.dispose(); train.dispose(); pics.dispose(); for (const b of built) b.dispose(); },
  };
};
