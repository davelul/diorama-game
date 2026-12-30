/** 3 · Stave Church Pines / Stavkirkeskogen — gameplay half. The land itself lives in land.ts. */
import type { LevelDef } from '../types';
import { BOUNDS, LAMP, ROPE, WATER_Y, blocked, colliders, height, paths, plots } from './land';

const L = [LAMP.x, LAMP.z] as [number, number];
export const def: LevelDef = {
  id: 'stave', index: 3,
  name: { en: 'Stave Church Pines', no: 'Stavkirkeskogen' },
  place: { en: 'Fig. 3 — Upper Valdres, 1:87', no: 'Fig. 3 — Øvre Valdres, 1:87' },
  blurb: {
    en: 'Stave church, raised about 1180 and tarred every other summer since. The dragons on the roof are there to keep evil out. They have made no mention of moths.',
    no: 'Stavkirke, reist omkring 1180 og tjæret annenhver sommer siden. Dragene på taket skal holde det onde ute. Om møll har de ikke sagt noe.',
  },
  bounds: BOUNDS, height, waterY: WATER_Y, blocked, colliders, paths,
  airPaths: [
    { pts: [[-30.5, -1], [-20, 2], [-12, 7], [-4, 3], L], width: 4 },          // between the trunks on the left
    { pts: [[30.5, 16], [21, 13], [10, 5], [4, -1], L], width: 4 },            // low over the tarn
  ],
  plots, lamp: LAMP, spawn: { x: -1.2, z: 3.2 },
  mechs: [{
    id: 'bell', name: { en: 'Ring the Bell', no: 'Ring med klokka' },
    desc: { en: 'One pull on the rope. Everything with too many legs forgets what it was doing, and every bird in the forest remembers.', no: 'Ett drag i tauet. Alt som har for mange bein, glemmer hva det holdt på med, og hver fugl i skogen kommer på noe.' },
    kind: 'interact', x: ROPE.x, z: ROPE.z, cd: 42, warn: 0.7, dur: 2.5, shapes: ['all'], effect: { stun: 2.5 },
  }],
  roster: {
    intro: [{ enemy: 'silverfish', wave: 1, weight: 0.8 }, { enemy: 'beetle', wave: 1, weight: 1 }, { enemy: 'woodworm', wave: 2, weight: 0.8 }, { enemy: 'moth', wave: 3, weight: 0.5 }, { enemy: 'larva', wave: 4, weight: 0.8 }, { enemy: 'mold', wave: 6, weight: 0.5 }, { enemy: 'dustbunny', wave: 8, weight: 0.5 }],
    miniboss: { enemy: 'spider', wave: 6 }, boss: { enemy: 'centipede' }, threat: 3,
  },
  waveCount: 12, startGold: 210,
  camera: { yaw: 0, pitch: 38, dist: 46, fov: 35 },   // lower and wider than its neighbours: the roofs are the reason to be here
};
