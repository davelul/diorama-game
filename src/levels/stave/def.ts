/** 3 · The Stave Wood — gameplay half. The land itself lives in land.ts. */
import type { LevelDef } from '../types';
import { BOUNDS, HOLLOW as H, LAMP, NEST as N, ROPE, STABBUR, WATER_Y, blocked, colliders, height, paths, plots } from './land';

const L = [LAMP.x, LAMP.z] as [number, number];
export const def: LevelDef = {
  id: 'stave', index: 3,
  name: { en: 'Stave Church Pines', no: 'Stavkirkeskogen' },
  place: { en: 'Under the oldest roofs', no: 'Under de eldste takene' },
  blurb: {
    en: 'The dragons on the roof were carved to scare off something worse. It has taken its time, but now it is on its way up the path.',
    no: 'Dragene på taket ble skåret for å skremme noe som var verre. Det har tatt seg god tid, men nå er det på vei opp stien.',
  },
  bounds: BOUNDS, height, waterY: WATER_Y, blocked, colliders, paths,
  airPaths: [
    // out of the dead giant on the left, over the fork between the roads
    { pts: [[H.x - 2.13, H.z - 1.49], [H.x, H.z], [H.x + 3.6, H.z + 2.5], [-17.6, 0.8], [-11, 5.4], [-4.2, 2.8], L], width: 4, gate: { s: 2.6, style: 'hollow', w: 1.6, h: 1.8, y: height(H.x, H.z) + H.up } },
    // out of the nest in the stabbur's loft, low over the tarn
    { pts: [[N.x - N.ox * 2.6, N.z - N.oz * 2.6], [N.x, N.z], [N.x + N.ox * 1.4, N.z + N.oz * 1.4], [20.4, 6.8], [13.6, 8.2], [7.4, 4.4], [2.6, -1.6], L], width: 4, gate: { s: 2.6, style: 'nest', w: 1.3, h: 1.3, y: height(STABBUR.x, STABBUR.z) + N.up } },
  ],
  plots, lamp: LAMP, spawn: { x: -1.2, z: 3.2 },
  mechs: [{
    id: 'bell', name: { en: 'Ring the Dragon Bell', no: 'Ring med drageklokka' },
    desc: { en: 'One pull, and the dragons on the roof answer. Everyone who hears it stands still until it is over.', no: 'Ett drag i tauet, og dragene på taket svarer. Alle som hører det, blir stående til det er over.' },
    kind: 'interact', x: ROPE.x, z: ROPE.z, cd: 42, warn: 0.7, dur: 2.5, shapes: ['all'], effect: { stun: 2.5 },
  }],
  roster: {
    intro: [{ enemy: 'silverfish', wave: 1, weight: 0.8 }, { enemy: 'beetle', wave: 1, weight: 1 }, { enemy: 'woodworm', wave: 2, weight: 0.8 }, { enemy: 'moth', wave: 3, weight: 0.5 }, { enemy: 'larva', wave: 4, weight: 0.8 }, { enemy: 'mold', wave: 6, weight: 0.5 }, { enemy: 'dustbunny', wave: 8, weight: 0.5 }],
    miniboss: { enemy: 'spider', wave: 6 }, boss: { enemy: 'centipede' }, threat: 3,
  },
  waveCount: 12, startGold: 210,
  camera: { yaw: 0, pitch: 38, dist: 46, fov: 35, turn: 110 },   // lower and wider than its neighbours: the roofs are the reason to be here
};
