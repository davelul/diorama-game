/** The next four islands: silk strings, wet stone, warm sand, lanterns in the rain. */
import type { SceneScore } from './types';

/** Moon Garden: hirajoshi on A (A B C E F). Five notes and a lot of air; a large bronze bell; a bamboo pipe that tips when it is full. */
export const GARDEN: SceneScore = {
  id: 'garden', title: 'Månehagen', key: 'a', scale: 'hirajoshi', bpm: 66, bar: 8, accents: [1, 0.5, 0.7, 0.55, 0.82, 0.5, 0.7, 0.55], room: 'outdoors', wet: 1, g: 0.88, tempo: { build: 0.92, wave: 1.18, boss: 1.55 }, safe: 'a b c e f', sig: { inst: 'shami', orn: 0.4 },
  leads: {
    shaku: { inst: 'shaku', g: 0.66, pan: 0.12, send: 0.5, orn: 0.45, late: 0.03 }, shami: { inst: 'shami', g: 0.86, pan: -0.25, send: 0.3, orn: 0.35 }, ens: { inst: 'ens', g: 0.67, pan: 0.05, send: 0.5, legato: 1 },
    koto: { inst: 'koto', oct: 0, g: 0.85, pan: -0.15, send: 0.4, orn: 0.5 }, low: { inst: 'koto', oct: -12, g: 0.8, pan: 0.2, send: 0.4, orn: 0.3 }, pipe: { inst: 'ocarina', oct: 0, g: 0.58, pan: 0.2, send: 0.55, orn: 0.35, late: 0.03 }, flute: { inst: 'flute', g: 0.58, pan: 0.15, send: 0.55, orn: 0.5, late: 0.03 },
    glass: { inst: 'glass', g: 0.52, pan: -0.2, send: 0.65 }, harp: { inst: 'harp', g: 0.72, pan: -0.35, send: 0.45 }, fiddle: { inst: 'violin', oct: -12, g: 0.55, pan: 0.25, send: 0.5 }, marimba: { inst: 'marimba', oct: 0, g: 0.7, pan: 0.3, send: 0.4 },
  },
  parts: [
    { id: 'moon', role: 'drone', inst: 'glass', notes: 'e4 a4', every: 4, pan: 0.1, send: 0.65, when: { b: 0.26, w: 0.18, d: 0.3, night: 1.4, out: 'H H2' } },
    { id: 'earth', role: 'drone', inst: 'bowbass', notes: 'a2 e3', every: 4, send: 0.35, when: { b: 0.26, w: 0.28, x: 0.3, out: 'H H2' } },
    { id: 'bronze', role: 'arp', inst: 'bell', n: 1, lo: 45, hi: 52, pat: '0 - - - | - - - - | - - - - | - - - - | - - - - | - - - - | - - - - | - - - -', cell: 2, ring: 20, vel: 0.6, pan: -0.45, send: 0.8, when: { b: 0.55, w: 0.42, x: 0.55 } },
    { id: 'strings', role: 'arp', inst: 'koto', n: 3, lo: 57, hi: 77, pat: '- - 0 - 1 - 2 - | - - - - - 1 0 - | - 2 - 1 - - 0 - | - - - - - - - -', cell: 1, ring: 6, vel: 0.4, pan: 0.35, send: 0.45, when: { b: 0.5, turn: [2, 1], out: 'H H2' } },
    { id: 'harp', role: 'arp', inst: 'harp', n: 3, lo: 57, hi: 77, pat: 'R - - 1 - 2 3 - | - - 4 - 3 - - -', cell: 1, ring: 8, vel: 0.45, pan: -0.35, send: 0.5, when: { b: 0.5, w: 0.3, turn: [2, 0], out: 'H H2' } },
    { id: 'river', role: 'arp', inst: 'koto', n: 4, lo: 52, hi: 74, pat: 'R 2 3 4 5 4 3 2 | R 2 3 4 6 5 4 3', cell: 1, ring: 5, vel: 0.45, pan: 0.32, send: 0.4, when: { b: 0.52, w: 0.55, in: 'H H2' } },
    { id: 'run', role: 'arp', inst: 'shami', n: 3, lo: 55, hi: 74, pat: '0 - 1 2 - 1 2 0 | 0 - 2 1 - 2 1 3', cell: 1, ring: 1, vel: 0.5, pan: 0.3, send: 0.25, when: { w: 0.5, min: 0.12 } },
    { id: 'bass', role: 'bass', inst: 'bass', lo: 33, pat: 'R _ _ - 5 _ - - | R _ - R 8 _ - -', alts: ['R _ - 5 8 _ a _'], cell: 1, send: 0.1, when: { w: 0.76 } },
    { id: 'dusk', role: 'pad', inst: 'ens', n: 3, lo: 60, hi: 77, pan: -0.15, send: 0.5, when: { b: 0.12, w: 0.28, min: 0.2, in: 'H H2' } },
    { id: 'wood', role: 'perc', hits: { clave: 'x.......|......o.', wood_lo: '...o..o.|..o.....' }, cell: 1, pan: 0.45, send: 0.4, when: { b: 0.14, w: 0.42 } },
    { id: 'drum', role: 'perc', hits: { taiko: 'x.....o.|x..o....', bodhran_t: '..o.oo.o' }, cell: 1, fill: { taiko: 'x..x.xx.' }, fills: [{ taiko: 'x.x.xxxx' }, { taiko: 'x...x.oo', bodhran_t: 'oooooooo' }], fillEvery: 4, send: 0.4, when: { w: 0.62, min: 0.2 } },
    { id: 'street', role: 'perc', hits: { bd: 'X..o..x.|X..x..o.', sn: '....X..,|....X.,.', hat: 'x,o,x,oo' }, cell: 1, fill: { sn: '....X.xx' }, fills: [{ sn: '....x.x.', tom_l: '.....x.x' }], fillEvery: 8, late: 0.008, pan: 0.05, send: 0.2, when: { w: 0.59, min: 0.42 } },
    { id: 'reeds', role: 'perc', hits: { seeds: 'o,o,o,oo' }, cell: 1, pan: -0.4, send: 0.3, when: { w: 0.34, min: 0.3 } },
    { id: 'moonrise', role: 'perc', hits: {}, cell: 1, into: 'H', pan: -0.2, send: 0.5, when: { w: 0.60, min: 0.1 } },
    { id: 'ripple', role: 'arp', inst: 'marimba', n: 3, lo: 57, hi: 76, pat: '0 1 2 1 0 1 2 1 0 1 2 1 0 1 2 1', cell: 0.5, ring: 1, vel: 0.45, pan: -0.3, send: 0.35, when: { w: 0.4, min: 0.72, x: 0.4 } },
    { id: 'blades', role: 'arp', inst: 'spic', n: 3, lo: 57, hi: 74, pat: '0 0 1 0 2 0 1 2', cell: 1, ring: 1, vel: 0.6, pan: -0.34, send: 0.3, when: { w: 0.45, min: 0.58, in: 'H H2 B2' } },
    { id: 'pad', role: 'pad', inst: 'strings', n: 3, lo: 52, hi: 70, send: 0.45, when: { w: 0.18, x: 0.36, d: 0.3, night: 1.5 } },
    { id: 'drop', role: 'arp', inst: 'celesta', n: 3, lo: 76, hi: 93, pat: '- - - - | - 2 - - | - - - - | 0 - 1 -', cell: 2, ring: 8, vel: 0.35, pan: 0.5, send: 0.8, when: { b: 0.32, w: 0.2, d: 0.5, night: 1.6 } },
    { id: 'oni', role: 'bass', inst: 'koto', lo: 45, pat: 'R - R u - R l R | R - R 5 - 8 5 R', cell: 1, pan: -0.1, send: 0.2, when: { x: 0.85 } },
    { id: 'oni2', role: 'bass', inst: 'bass', lo: 33, pat: 'R _ R _ _ _ l _ ', cell: 1, send: 0.15, when: { x: 0.9 } },
    { id: 'taiko', role: 'perc', hits: { taiko: 'X..xX.x.|X.xxX.xx', clave: '....x...|....x.x.', bodhran_t: 'o.oo.oo.', boom: 'x.......|........' }, cell: 1, fill: { taiko: 'XxxxXXXX' }, fillEvery: 4, send: 0.4, when: { x: 0.8 } },
  ],
  sections: {
    I: { ch: 'A5 | A5 | Fmaj7 | A5' },
    A: {
      ch: 'Am | Fmaj7 | Am | Esus4 | Fmaj7 | Am | Esus4 | A5',
      mel: 'a4 b4 f4 a4 e5:4! | f5:3 e5 c5:4 | b4 c5 a4 b4 e5:4 | b4:6 -:2 | a5:3! f5 e5:2 c5:2 | e5:2 c5 b4 a4:4 | b4:2 c5 b4 e4:4 | a4:7 -:1',
      lines: { cnt: 'a3:4 e4:4 | c4:8 | e4:8 | e4:4 a3:4 | f4:4 c4:4 | c4:4 e4:4 | e4:8 | e4:8' },
    },
    A2: {
      ch: 'A5 | Fmaj7 | Am | Fmaj7 | Esus4 | Am | Fmaj7 Esus4 | A5',
      mel: 'a4 b4 f4 a4 e5:4! | a5:4 f5:2 e5:2 | c6:3! b5 a5:4 | f5:2 e5:2 c5:4 | b4:2 e5:2 b5:4 | a5:2 e5 c5 a4:4 | f4:2 a4:2 b4:2 e5:2 | a4:7 -:1',
      lines: { cnt: 'e4:8 | c4:4 f4:4 | e4:4 a4:4 | a4:4 e4:4 | e4:8 | c4:4 e4:4 | c4:4 e4:4 | e4:8' },
    },
    B: {
      ch: 'Fmaj7 | Fmaj7 | Am | Am | Esus4 | Esus4 | Fmaj7 | Esus4',
      mel: 'e5:4 f5:4 | a5:6! f5:2 | e5:8 | c5:2 b4:2 a4:4 | b4:4 e5:4 | a5:2 b5:6! | c6:4 a5:4 | b5:4 e5:4',
      lines: { cnt: 'a4:8 | c5:4 e4:4 | c5:8 | e4:8 | a4:4 b4:4 | e4:8 | f4:4 e4:4 | a4:4 b4:4' },
    },
    B2: {
      ch: 'Fmaj7 | Am | Esus4 | Am | Fmaj7 | Am | Esus4 | A5',
      mel: 'c6:6! b5:2 | a5:4 e5:4 | b5:4 a5:2 e5:2 | c5:6 b4:2 | a4:2 c5:2 f5:4 | e5:8 | e5:2 b4:2 a4:2 b4:2 | a4:7 -:1',
      lines: { cnt: 'f4:4 a4:4 | c5:8 | e4:4 b4:4 | a4:4 e4:4 | f4:8 | a4:4 c5:4 | a4:4 e4:4 | e4:8' },
    },
    /** Two notes the scale had been keeping back, and the garden has a horizon. */
    H: {
      ch: 'Fmaj7 | G | Em7 | Am | Dm7 | Em7 | F G | Am Em7', scale: ['a', 'aeolian'], pu: 'a4 b4 g4 a4', dyn: 1.05,
      mel: 'a5:4! g5 a5 e5:2 | d5:3 e5 g5:4 | b4:2 d5 e5 g5:4 | e5:6 c5:2 | f5:3 e5 d5:2 a5:2 | g5:3 e5 b4:4 | c5:2 d5 e5 d5:2 b4:2 | a4:8',
      lines: { cnt: 'c4:4 a4:4 | b4:4 d4:4 | g4:8 | c5:4 a4:4 | a4:4 f4:4 | b3:4 e4:4 | a4:4 g4:4 | e4:4 b3:4' },
    },
    H2: {
      ch: 'Fmaj7 | G | E7/G# | Am | Dm7 | Am/E | F G | A5', scale: ['a', 'aeolian'], pu: 'a4 b4 g4 a4', dyn: 1.08,
      mel: 'a5:4! b5 c6 a5:2 | b5:3 a5 g5:4 | g#5:3 a5 b5:4 | c6:6! a5:2 | a5:2 f5 a5 d6:4! | c6:3 b5 a5:2 e5:2 | f5 a5 c6:2 b5 d6 g5:2 | a5:8',
      lines: { cnt: 'c5:4 f4:4 | d4:4 b4:4 | e4:4 b4:4 | c5:4 e4:4 | f4:4 a4:4 | e4:8 | f4:4 g4:4 | e4:8' },
    },
    S: { ch: 'Fmaj7 | Am | Fmaj7 | Esus4 | Fmaj7 | Am | Esus4 | Esus4', mel: 'a5:8 | e5:8 | c6:4 b5:4 | b5:8 | a5:4 f5:4 | e5:8 | b4:8 | -:8' },
    X: {
      ch: 'Am | Am | Fmaj7 | Am | Fmaj7 | Esus4 | Am | Esus4',
      mel: 'a4:2! b4:2 f4:2 a4:2 | e5:8! | f5:4 a5:4 | e5:6 c5:2 | a5:4 c6:4! | b5:6 a5:2 | e5:4 c5:4 | b4:4 e5:4',
      lines: { cnt: 'a4:8 | a4:4 c5:4 | c5:8 | a4:8 | f4:4 e4:4 | e4:4 a4:4 | a4:8 | a4:4 b4:4' },
    },
    X2: {
      ch: 'Fmaj7 | Esus4 | Am | Fmaj7 | Am | Esus4 | Fmaj7 | Esus4',
      mel: 'a5 b5 f5 a5 e6:4! | b5:4 e5:4 | c6 e6 c6 b5 a5:4 | f5:4 c5:4 | a4:2 b4:2 c5:2 e5:2 | b5:4! a5:4 | f5:2 e5:2 c5:4 | b4:8',
      lines: { cnt: 'c5:8 | a4:8 | e5:4 c5:4 | a4:8 | e4:8 | e5:8 | a4:4 f4:4 | e4:8' },
    },
  },
  form: {
    build: 'I:- A:koto H:shaku,koto=cnt I:- A2:pipe B:glass,harp=cnt H2:koto,fiddle=cnt I:- A:low B2:koto,glass=cnt H:harp,glass=cnt A2:harp',
    wave: 'A:koto,fiddle=cnt H:shaku,fiddle,low=cnt H2:shaku,ens,koto=cnt A2:shami,low=cnt B:pipe,fiddle=cnt B2:flute,koto=cnt H:koto,ens,low=cnt H2:shaku,ens,fiddle=cnt A:marimba,shami B:koto,shaku A2:fiddle,koto=cnt H^2:shami,ens,fiddle=cnt H2^2:shaku,ens,fiddle=cnt B2:shaku,fiddle=cnt',
    boss: 'X:low,fiddle=cnt X2:koto,fiddle=cnt X:fiddle,low,pipe=cnt X2:flute,koto,fiddle=cnt X^1:ens,low,fiddle=cnt X2^1:ens,koto,fiddle=cnt', draft: 'S:glass S:koto',
  },
};

/** The Drowned Temple: G dorian in 12/8. The marimba counts in four, the kalimba in three, and the water does not count. */
export const TEMPLE: SceneScore = {
  id: 'temple', title: 'Det druknede tempelet', key: 'g', scale: 'dorian', bpm: 142, bar: 12, accents: [1, 0.5, 0.6, 0.8, 0.5, 0.6, 0.9, 0.5, 0.6, 0.8, 0.5, 0.62], room: 'hall', wet: 0.75, g: 0.889, tempo: { build: 0.86, wave: 1, boss: 1.1 }, safe: 'g a c d f', sig: { inst: 'marimba', oct: 0, orn: 0.2, with: { inst: 'tongue', oct: -12, g: 0.35 } },
  leads: {
    saron: { inst: 'saron', g: 0.72, pan: -0.25, send: 0.4 }, ens: { inst: 'ens', oct: 0, g: 0.70, pan: 0, send: 0.45, legato: 1 }, aah: { inst: 'aah', oct: 0, g: 0.58, pan: 0.1, send: 0.55, legato: 1 },
    ocarina: { inst: 'ocarina', oct: 12, g: 0.6, pan: 0.12, send: 0.5, orn: 0.35 }, kalimba: { inst: 'kalimba', oct: 0, g: 0.95, pan: -0.15, send: 0.35, orn: 0.2 }, flute: { inst: 'flute', oct: 0, g: 0.68, pan: 0.2, send: 0.5, orn: 0.4 }, marimba: { inst: 'marimba', oct: 0, g: 0.85, pan: 0.25, send: 0.35 }, choir: { inst: 'choir', oct: 0, g: 0.48, send: 0.6 },
    tongue: { inst: 'tongue', g: 0.85, pan: -0.2, send: 0.45 }, horn: { inst: 'horn', oct: -12, g: 0.66, pan: 0.2, send: 0.5 }, viola: { inst: 'violin', g: 0.45, pan: -0.25, send: 0.45 },
  },
  parts: [
    { id: 'k3', role: 'arp', inst: 'kalimba', n: 4, lo: 55, hi: 79, pat: '0 2 3 1 2 4 0 2 3 1 3 5 | 0 2 3 1 2 4 5 4 3 2 1 2', cell: 1, ring: 5, vel: 0.5, pan: -0.35, send: 0.35, when: { b: 0.62, w: 0.5 } },
    { id: 'm4', role: 'arp', inst: 'marimba', n: 3, lo: 50, hi: 69, pat: '0 - - - 1 - - - 2 - - - | 1 - - - 0 - - - 2 - 1 -', cell: 1, ring: 3, vel: 0.65, pan: 0.35, send: 0.3, when: { b: 0.42, w: 0.56 } },
    { id: 'polos', role: 'arp', inst: 'saron', n: 3, lo: 62, hi: 79, pat: '0 - 2 1 - 2 0 - 2 1 - 0', cell: 1, ring: 1, vel: 0.42, pan: -0.42, send: 0.35, when: { w: 0.42, min: 0.32, in: 'H H2 A2 C' } },
    { id: 'sangsih', role: 'arp', inst: 'saron', n: 3, lo: 62, hi: 79, pat: '- 3 - - 3 - - 3 - - 3 -', cell: 1, ring: 1, vel: 0.4, pan: 0.42, send: 0.35, when: { w: 0.42, min: 0.5, in: 'H H2 A2 C' } },
    { id: 'm2', role: 'arp', inst: 'marimba', n: 3, lo: 62, hi: 81, pat: '- 0 - 2 - 1 - 2 - 1 - 2', cell: 1, ring: 1, vel: 0.5, pan: 0.15, send: 0.3, when: { w: 0.4, min: 0.72, x: 0.4 } },
    { id: 'bass', role: 'bass', inst: 'ebass', lo: 31, pat: 'R _ _ - - 5 _ _ - - l _ | R _ _ - - 8 _ _ 5 _ a _', alts: ['R _ _ R _ 5 8 _ 5 _ _ a'], cell: 1, send: 0.08, when: { b: 0.36, w: 0.84 } },
    { id: 'mist', role: 'pad', inst: 'choir', n: 3, lo: 55, hi: 74, send: 0.65, when: { b: 0.2, w: 0.2, d: 0.35, x: 0.4, night: 1.5 } },
    { id: 'pool', role: 'pad', inst: 'glass', n: 2, lo: 62, hi: 79, pan: 0.1, send: 0.6, when: { b: 0.2, w: 0.14, d: 0.3 } },
    { id: 'sun', role: 'pad', inst: 'strings', n: 3, lo: 55, hi: 74, pan: -0.1, send: 0.45, when: { b: 0.14, w: 0.28, in: 'H H2 B' } },
    { id: 'drip', role: 'arp', inst: 'bubble', n: 4, lo: 67, hi: 91, pat: '- - - - 3 - - - - - - - | - 1 - - - - - - 2 - - -', cell: 1, vel: 0.5, pan: 0.5, send: 0.7, when: { b: 0.35, w: 0.25, d: 0.4 } },
    { id: 'hands', role: 'perc', hits: { doum: 'x.....o..x..|x....x..o...', ka: '..o.o..o..o.|..oo..o..o.o', shaker: 'o,,o,,o,,o,,' }, cell: 1, fill: { doum: 'x..x.x..xx..', ka: '..o.o.oo..oo' }, fills: [{ doum: 'x.x..xx.x.x.' }, { ka: 'oo.oo.oo.ooo' }], fillEvery: 4, pan: -0.1, send: 0.25, when: { w: 0.62, min: 0.1 } },
    { id: 'logs', role: 'perc', hits: { wood_lo: 'x...x...x...', wood_hi: '..o..o..o.oo', seeds: '...o.....o..' }, cell: 1, pan: 0.4, send: 0.3, when: { b: 0.14, w: 0.38, min: 0.3 } },
    { id: 'steps', role: 'perc', hits: { bd: 'X.....x.....|X.....x..o..', clap: '...x.....x..', tom_l: '.........o.x|............' }, cell: 1, fill: { tom_h: '......x.x...', tom_l: '.........xxx' }, fillEvery: 8, send: 0.25, when: { w: 0.65, min: 0.45 } },
    { id: 'falls', role: 'perc', hits: {}, cell: 1, into: 'H', pan: 0.2, send: 0.4, when: { w: 0.54, min: 0.15 } },
    { id: 'idol', role: 'bass', inst: 'bass', lo: 31, pat: 'R - R u - l R - R 5 - 8 | R - R u - l R - 5 l - a', cell: 1, stac: true, send: 0.12, when: { x: 1 } },
    { id: 'idol2', role: 'arp', inst: 'tongue', n: 3, lo: 50, hi: 69, pat: '0 - 1 - 2 - 0 - 1 - 2 -', cell: 1, ring: 2, vel: 0.6, pan: -0.3, send: 0.35, when: { x: 0.6 } },
    { id: 'procession', role: 'perc', hits: { taiko: 'X.....x..X..|X..x..X.x.x.', doum: '...x.x...x.x', ka: 'o.oo.oo.oo.o', boom: 'x...........|............' }, cell: 1, fill: { taiko: 'X..X..X.XXXX' }, fillEvery: 4, send: 0.35, when: { x: 0.72 } },
    { id: 'glow', role: 'arp', inst: 'celesta', n: 3, lo: 74, hi: 91, pat: '- - - - | - - 2 - | - - - - | 0 - - 1', cell: 3, ring: 9, vel: 0.35, pan: 0.5, send: 0.75, when: { b: 0.28, w: 0.2, d: 0.5, night: 1.6 } },
  ],
  sections: {
    I: { ch: 'Gm7 | C9 | Gm7 | C9' },
    A: {
      ch: 'Gm7 | Gm7 | C9 | C9 | Ebmaj7 | F | Gm7 | Gm7',
      mel: 'g4:2 a4 f4:2 g4 d5:6! | c5:3 bb4:3 g4:6 | g4:2 a4 e4:2 g4 d5:6! | c5:3 d5:3 e5:6 | d5:3 bb4:3 g4:6 | a4:3 c5:3 f5:6! | d5:2 f5 d5:2 c5 bb4:3 g4:3 | g4:9 -:3',
      lines: { cnt: 'bb4:6 f4:6 | d4:12 | e4:6 g4:6 | bb4:12 | g4:6 d5:6 | c5:6 a4:6 | f4:6 d4:6 | bb4:12' },
    },
    A2: {
      ch: 'Gm7 | Gm7 | C9 | C9 | Ebmaj7 | F | Gm7 | Gm7',
      mel: 'g4:2 a4 f4:2 g4 d5:6! | f5:3 d5:3 bb4:6 | g5:3! e5:3 d5:6 | c5:3 d5:3 e5:3 g5:3 | bb5:6! g5:6 | a5:3 f5:3 c5:6 | d5:2 f5 d5:2 c5 bb4:3 c5:3 | g4:9 -:3',
      lines: { cnt: 'd4:12 | f4:6 g4:6 | bb4:6 g4:6 | e4:12 | g4:6 bb4:6 | c5:6 a4:6 | bb4:6 f4:6 | d4:12' },
    },
    B: {
      ch: 'Cm7 | F | Bbmaj7 | Ebmaj7 | Cm7 | F | Gm | Dm7', scale: ['bb', 'major'],
      mel: 'eb5:6 g5:6! | a5:3 g5:3 f5:6 | f5:3 d5:3 bb4:6 | g5:9 f5:3 | eb5:3 d5:3 c5:3 eb5:3 | f5:6 a5:6! | g5:2 a5 f5:2 g5 d5:6 | a5:6 f5:6',
      lines: { cnt: 'g4:6 bb4:6 | c5:12 | d4:6 f4:6 | bb4:12 | g4:12 | a4:6 c5:6 | bb4:12 | f4:6 a4:6' },
    },
    C: { ch: 'Gm7 | C9 | Gm7 | C9 | Ebmaj7 | Dm7 | Cm7 | C9', mel: 'd5:12 | -:6 e5:6 | bb5:9 a5:3 | g5:12 | -:6 d5:6 | f5:9 a5:3 | g5:12 | -:12', lines: { cnt: 'g4 bb4 d5 g4 bb4 d5 g4 bb4 d5 g4 bb4 d5 | g4 bb4 e5 g4 bb4 e5 g4 bb4 e5 g4 bb4 e5 | g4 bb4 d5 g4 bb4 d5 g4 bb4 d5 g4 bb4 d5 | g4 bb4 e5 g4 bb4 e5 g4 bb4 e5 g4 bb4 e5 | g4 bb4 d5 g4 bb4 d5 g4 bb4 d5 g4 bb4 d5 | f4 a4 d5 f4 a4 d5 f4 a4 d5 f4 a4 d5 | eb4 g4 c5 eb4 g4 c5 eb4 g4 c5 eb4 g4 c5 | e4 g4 c5 e4 g4 c5 e4 g4 c5 e4 g4 bb4' } },
    /** The water drains from the courtyard and the sun gets down to the floor. */
    H: {
      ch: 'Ebmaj7 | F | Dm7 | Gm7 | Cm7 | F | Bb | Dm7', scale: ['bb', 'major'], pu: 'g4:2 a4 f4:2 g4', dyn: 1.05,
      mel: 'g5:6! f5:3 d5:3 | c5:3 f5:3 a5:6 | a5:5 g5 f5:3 d5:3 | bb4:3 d5:3 g5:6 | bb5:5! a5 g5:3 eb5:3 | a5:3 f5:3 c5:6 | d5:3 f5:3 bb5:6 | a5:12',
      lines: { cnt: 'bb4:12 | a4:12 | f4:6 a4:6 | d4:12 | g4:6 c5:6 | c5:6 a4:6 | f4:6 d5:6 | d4:12' },
    },
    H2: {
      ch: 'Ebmaj7 | F | D7/F# | Gm | Cm7 | F7 | Bb C9 | Gm7', scale: ['bb', 'major'], pu: 'g4:2 a4 f4:2 g4', dyn: 1.08,
      mel: 'g5:6! bb5:6 | c6:6 a5:3 f5:3 | a5:5 bb5 c6:6 | d6:9! bb5:3 | eb6:3 d6:3 c6:3 g5:3 | a5:3 c6:3 eb6:6 | d6:3 bb5:3 g5:3 e5:3 | g5:9 -:3',
      lines: { cnt: 'bb4:6 d5:6 | c5:6 a4:6 | c5:6 f#4:6 | g4:6 d5:6 | g4:6 bb4:6 | a4:6 c5:6 | f4:6 bb4:6 | d4:12' },
    },
    S: { ch: 'Ebmaj7 | F | Gm7 | C9 | Ebmaj7 | F | C7sus | C7sus', mel: 'g5:12 | a5:12 | bb5:6 f5:6 | e5:12 | d5:6 g5:6 | c5:12 | f5:12 | -:12' },
    X: {
      ch: 'Gm | Gm | Eb | D7 | Gm | Cm | Eb | D7', scale: ['g', 'harmonic'],
      mel: 'g4:6! a4:6 | f#4:6 g4:6 | bb4:6 eb5:6! | d5:6 c5:6 | d5:6 g5:6! | eb5:6 c5:6 | bb4:6 g4:6 | a4:6 f#4:6',
      lines: { cnt: 'd5:12 | d5:12 | g4:12 | a4:6 f#4:6 | bb4:12 | g4:12 | eb4:6 bb4:6 | c5:6 d5:6' },
    },
    X2: {
      ch: 'Gm | Eb | Cm | D7 | Gm/Bb | Cm | Am7b5 | D7', scale: ['g', 'harmonic'],
      mel: 'g4 a4 f#4 g4:3 d5:6! | eb5:6 bb4:6 | c5 d5 b4 c5:3 g5:6! | f#5:6 d5:6 | g5:3 d5:3 bb4:6 | eb5:3 c5:3 g4:6 | c5:6 eb5:6 | d5:12',
      lines: { cnt: 'bb4:12 | g4:12 | eb4:6 g4:6 | a4:12 | d5:12 | g4:12 | eb4:6 a4:6 | f#4:6 a4:6' },
    },
  },
  form: {
    build: 'I:- A:kalimba H:flute,marimba=cnt I:- C:flute A2:ocarina H2:kalimba,viola=cnt I:- B:tongue A:marimba H:ocarina,tongue=cnt C:choir',
    wave: 'A:flute,viola=cnt H:ocarina,ens,viola=cnt H2:ens,flute,horn=cnt C:ocarina,marimba=cnt A2:flute,viola=cnt B:saron,ocarina,viola=cnt H:flute,aah,horn=cnt H2:ens,aah,horn=cnt A:marimba,kalimba A2:choir,kalimba C:tongue,marimba=cnt B:viola,flute/h H^2:ocarina,ens,horn=cnt H2^2:ens,aah,flute,horn=cnt',
    boss: 'X:horn,viola=cnt X2:marimba,horn=cnt X:choir,horn,viola=cnt X2:viola,flute,horn=cnt X^1:ens,horn,viola=cnt X2^1:ens,marimba,horn=cnt', draft: 'S:kalimba S:choir',
  },
};

/** Starwell: D hijaz over a maqsum. In this mode the turn is already a sigh. */
export const OASIS: SceneScore = {
  id: 'oasis', title: 'Stjernebrønnen', key: 'd', scale: 'hijaz', bpm: 98, bar: 8, accents: [1, 0.55, 0.7, 0.6, 0.88, 0.5, 0.72, 0.6], room: 'outdoors', wet: 0.7, g: 0.99, tempo: { build: 0.86, wave: 1.02, boss: 1.22 }, safe: 'd g a c', sig: { inst: 'oud', orn: 0.5 },
  leads: {
    ens: { inst: 'ens', oct: 0, g: 0.70, pan: -0.15, send: 0.4, legato: 0.99 }, ensl: { inst: 'ens', oct: -12, g: 0.62, pan: 0.2, send: 0.4, legato: 0.99 },
    oud: { inst: 'oud', oct: 0, g: 0.95, pan: -0.12, send: 0.25, orn: 0.5 }, low: { inst: 'oud', oct: -12, g: 0.9, pan: 0.15, send: 0.25, orn: 0.4 }, ney: { inst: 'flute', oct: 0, g: 0.62, pan: 0.2, send: 0.5, orn: 0.6, late: 0.025 }, violin: { inst: 'violin', oct: 0, g: 0.5, pan: -0.3, send: 0.4, orn: 0.4 }, viola: { inst: 'violin', oct: -12, g: 0.55, pan: -0.2, send: 0.4, orn: 0.3 },
    santur: { inst: 'dulcimer', oct: 0, g: 0.75, pan: 0.35, send: 0.35, orn: 0.4 }, horn: { inst: 'horn', oct: -12, g: 0.62, pan: 0.2, send: 0.4 }, choir: { inst: 'choir', oct: -12, g: 0.45, send: 0.6 },
  },
  parts: [
    { id: 'drone', role: 'drone', inst: 'strings', notes: 'd3 a3', every: 4, pan: 0, send: 0.4, when: { b: 0.3, w: 0.24, d: 0.35, x: 0.25, out: 'H H2' } },
    { id: 'tanpura', role: 'arp', inst: 'oud', n: 1, lo: 50, hi: 61, pat: 'R - - 5 - - 8 - ', cell: 1, ring: 8, vel: 0.4, pan: 0.2, send: 0.3, when: { b: 0.5, turn: [2, 0] } },
    { id: 'qanun', role: 'arp', inst: 'dulcimer', n: 4, lo: 57, hi: 79, pat: '0 - 1 2 - 3 - 2 | - - 4 3 - 2 1 -', cell: 1, ring: 4, vel: 0.42, pan: 0.4, send: 0.4, when: { b: 0.42, w: 0.34, turn: [2, 1], out: 'H H2' } },
    { id: 'palms', role: 'arp', inst: 'dulcimer', n: 4, lo: 55, hi: 77, pat: 'R 2 3 4 5 4 3 2 | R 2 3 4 3 5 4 3', cell: 1, ring: 3, vel: 0.44, pan: 0.38, send: 0.35, when: { b: 0.44, w: 0.46, in: 'H H2' } },
    { id: 'bass', role: 'bass', inst: 'ebass', lo: 33, pat: 'R _ - R _ - 5 - | R _ - 8 _ - l u', alts: ['R - R R 5 _ 8 a'], cell: 1, send: 0.06, when: { b: 0.2, w: 0.85 } },
    { id: 'maqsum', role: 'perc', hits: { doum: 'X...X...', tek: '.x.x..x.|.x.x..xo', ka: '..,..o.,' }, cell: 1, fill: { doum: 'X..xX...', tek: '.xx..xxx' }, fills: [{ tek: 'xx.xx.xx' }, { doum: 'X.X.X.X.', tek: '.x.x.x.x' }], fillEvery: 4, pan: -0.08, send: 0.2, when: { b: 0.2, w: 0.78 } },
    { id: 'riq', role: 'perc', hits: { tamb: 'o,o,xo,o', zill: '....o...|..o.o.o.' }, cell: 1, pan: 0.35, send: 0.25, when: { w: 0.42, min: 0.2 } },
    { id: 'crowd', role: 'perc', hits: { clap: '....x...|....x.x.', bd: 'X..o.x..' }, cell: 1, late: 0.006, pan: 0.05, send: 0.25, when: { w: 0.59, min: 0.4 } },
    { id: 'gate', role: 'perc', hits: {}, cell: 1, into: 'H', pan: 0.2, send: 0.35, when: { w: 0.54, min: 0.15 } },
    { id: 'unison', role: 'arp', inst: 'spic', n: 3, lo: 50, hi: 69, pat: '0+1 - - 2 - 0 2 - | 0+1 - - 2 0 - 1 2', cell: 1, ring: 1, vel: 0.6, pan: -0.35, send: 0.25, when: { w: 0.5, min: 0.42 } },
    { id: 'sixteenths', role: 'arp', inst: 'dulcimer', n: 3, lo: 62, hi: 79, pat: '0 0 1 0 2 0 1 0 0 0 1 0 2 1 2 1', cell: 0.5, ring: 1, vel: 0.45, pan: 0.4, send: 0.3, when: { w: 0.36, min: 0.75, x: 0.4, out: 'H H2' } },
    { id: 'heat', role: 'pad', inst: 'strings', n: 3, lo: 55, hi: 73, send: 0.45, when: { b: 0.1, w: 0.22, x: 0.36, d: 0.3, night: 1.7 } },
    { id: 'stars', role: 'arp', inst: 'glock', n: 3, lo: 77, hi: 94, pat: '- - - 1 | - - - - | - 2 - - | - - - 0', cell: 2, ring: 8, vel: 0.35, pan: 0.5, send: 0.75, when: { b: 0.2, w: 0.14, d: 0.45, night: 2 } },
    { id: 'jinn', role: 'bass', inst: 'oud', lo: 38, pat: 'R u R l R - 5 l | R u R l 5 8 u R', cell: 1, pan: -0.1, send: 0.15, when: { x: 0.9 } },
    { id: 'jinn2', role: 'bass', inst: 'bass', lo: 33, pat: 'R _ _ R _ _ R _ ', cell: 1, send: 0.12, when: { x: 0.9 } },
    { id: 'storm', role: 'perc', hits: { doum: 'X..X..X.', taiko: 'X.......|X...x.xx', tek: '.xx.xx.x', tamb: 'oxoxoxox', boom: 'x.......|........' }, cell: 1, fill: { doum: 'X.XXX.XX' }, fillEvery: 4, send: 0.25, when: { x: 0.75 } },
  ],
  sections: {
    I: { ch: 'D5 | D5 | Eb/D | D5' },
    A: {
      ch: 'D | D | Eb | D | Gm | Cm | Eb | D',
      mel: 'd5:2 eb5 c5 d5 a5:3! | g5 a5 f#5 g5 f#5 eb5 d5:2 | g5:2 f#5 g5 eb5:4 | f#5:2 eb5 d5:5 | g5:2 a5 f#5 g5 bb5:3! | c6:2 bb5 a5 g5:4 | bb5 a5 g5 f#5 g5:2 eb5:2 | d5:7 -:1',
      lines: { cnt: 'a4:8 | d4:4 f#4:4 | bb4:8 | a4:8 | d5:4 bb4:4 | eb5:4 c5:4 | g4:4 bb4:4 | a4:8' },
    },
    A2: {
      ch: 'D | D | Gm | D | Cm | D | Eb Cm | D',
      mel: 'd5:2 eb5 c5 d5 a5:3! | bb5 a5 g5 f#5 a5:4 | bb5:3! a5 g5:2 d5:2 | f#5:2 g5 f#5 eb5 d5:3 | eb5:3 d5 c5:2 eb5:2 | d5:2 f#5:2 a5:4! | bb5:2 g5:2 eb5:2 c5:2 | d5:7 -:1',
      lines: { cnt: 'f#4:4 a4:4 | d5:8 | d5:4 bb4:4 | a4:8 | g4:4 c5:4 | a4:4 d5:4 | g4:4 g4:4 | f#4:8' },
    },
    B: {
      ch: 'Gm | Gm | Cm | D | Gm | Eb | Cm | D',
      mel: 'd6:6! c6:2 | bb5:4 g5:4 | c6:3 bb5 g5:4 | a5:4 f#5:4 | bb5:3 a5 bb5:4 | g5:4 eb5:4 | g5:2 eb5:2 c5:4 | d5:3 eb5 f#5:4',
      lines: { cnt: 'g4:4 bb4:4 | d5:8 | eb5:8 | d5:4 a4:4 | d5:8 | bb4:4 g4:4 | c5:8 | a4:8' },
    },
    C: { ch: 'D5 | D5 | Eb/D | D5 | Gm/D | D | Cm/D | D5', mel: 'd5:.5 eb5:.5 f#5:.5 g5:.5 a5:6t | -:8 | bb5 a5 g5 f#5 g5 f#5 eb5 d5 | c5:2 d5:6t | a5:.5 bb5:.5 a5:.5 g5:.5 d5:4 -:2 | g5 f#5 eb5 f#5 d5:4 | c5:.5 d5:.5 eb5:.5 c5:.5 d5:6t | -:8' },
    /** Over the last dune: water, and lamps, and somebody already dancing. */
    H: {
      ch: 'Ebmaj7 | F | Bb/D | Gm | Cm | D | Eb | D', scale: ['g', 'harmonic'], pu: 'd5 eb5 c5 d5', dyn: 1.05,
      mel: 'd6:4! c6 bb5 g5:2 | a5:3 bb5 c6:4 | bb5:3 c6 d6:2 f6:2 | d6:6! bb5:2 | eb6:2 d6 c6 g5:4 | f#5:2 g5 a5 d6:4 | bb5:3 a5 g5:2 eb5:2 | a5:8',
      lines: { cnt: 'g4:4 bb4:4 | c5:4 a4:4 | d5:4 bb4:4 | g4:4 d5:4 | c5:4 eb5:4 | d5:4 a4:4 | bb4:4 g4:4 | f#4:4 a4:4' },
    },
    H2: {
      ch: 'Ebmaj7 | F | D7/F# | Gm | Cm | Gm/D | Eb D7 | D5', scale: ['g', 'harmonic'], pu: 'd5 eb5 c5 d5', dyn: 1.08,
      mel: 'd6:4! eb6 d6 bb5:2 | c6:3 a5 f5:4 | a5:3 bb5 c6:2 d6:2 | bb5:4 d6:4! | eb6:3! d6 c6:2 eb6:2 | d6:3 c6 bb5:2 g5:2 | g5 a5 bb5 g5 f#5:2 a5:2 | d5:8',
      lines: { cnt: 'bb4:4 g4:4 | a4:4 c5:4 | c5:4 a4:4 | d5:4 g4:4 | g4:4 c5:4 | d5:4 bb4:4 | bb4:4 c5:4 | a4:8' },
    },
    S: { ch: 'Gm | Gm | Cm | D | Eb | Cm | Dsus4 | Dsus4', mel: 'bb5:8 | d6:8 | c6:4 g5:4 | a5:8 | g5:8 | eb5:4 c5:4 | a5:8 | -:8' },
    X: {
      ch: 'D | D | Eb | D | Gm | Eb | Cm | D',
      mel: 'd5:4! eb5:4 | c5:4 d5:4 | bb5:6! g5:2 | a5:4 f#5:4 | g5:4 bb5:4 | g5:4 eb5:4 | c5:4 eb5:4 | d5:8',
      lines: { cnt: 'f#4:8 | a4:8 | g4:4 eb5:4 | d5:8 | bb4:4 d5:4 | bb4:8 | g4:8 | a4:4 f#4:4' },
    },
    X2: {
      ch: 'Gm | D | Cm | D | Gm | Cm | Eb | D',
      mel: 'd6:2! c6 bb5 a5 bb5 g5:2 | f#5:4 a5:4 | c6 bb5 a5 bb5 g5:2 eb5:2 | f#5 g5 f#5 eb5 d5:4 | bb5:4! d6:4 | c6:4 g5:4 | bb5 a5 g5 f#5 g5:4 | f#5:4 d5:4',
      lines: { cnt: 'g4:8 | a4:4 d5:4 | eb5:8 | a4:8 | d5:4 g4:4 | eb5:4 c5:4 | g4:8 | a4:8' },
    },
  },
  form: {
    build: 'I:- C:oud H:ney,viola=cnt I:- A:low A2:oud H2:santur,viola=cnt I:- B:ney C:santur A:oud,viola=cnt H:oud,viola=cnt',
    wave: 'A:oud,viola=cnt H:ens,oud,viola=cnt H2:ens,ney,horn=cnt B:ney,viola=cnt A2:santur,ney A:violin,oud B:violin,oud=cnt H:ens,ensl,oud,horn=cnt H2:ens,ensl,santur,horn=cnt C:oud A:ney,oud A2:violin,viola/h H^2:ens,ensl,oud,horn=cnt H2^2:ens,ensl,ney,horn=cnt B:santur,ney/h,viola=cnt',
    boss: 'X:horn,viola=cnt X2:violin,oud,horn=cnt X:choir,horn,viola=cnt X2:ney,santur,horn=cnt X^1:ens,horn,viola=cnt X2^1:ens,oud,horn=cnt', draft: 'S:ney S:santur',
  },
};

/** Rain City: a C minor jazz waltz heard through a wet window. Brushes, upright bass, an electric piano far back, and a koto on the two and the three. */
export const RAINCITY: SceneScore = {
  id: 'raincity', title: 'Regnbyen', key: 'c', scale: 'dorian', bpm: 128, bar: 6, swing: 0.64, accents: [0.95, 0.55, 0.8, 0.6, 0.86, 0.66], room: 'outdoors', wet: 0.9, g: 0.94, tempo: { build: 0.88, wave: 1, boss: 1.16 }, safe: 'c eb f g', sig: { inst: 'vibes' },
  leads: {
    vib: { inst: 'vibes', oct: 0, g: 0.8, pan: 0.28, send: 0.4, late: 0.012 }, clar: { inst: 'clar', oct: 0, g: 0.62, pan: -0.15, send: 0.35, orn: 0.4, late: 0.022 }, piano: { inst: 'piano', oct: 0, g: 0.85, pan: 0.05, send: 0.3, late: 0.01, orn: 0.2 }, ens: { inst: 'ens', oct: 0, g: 0.64, pan: -0.1, send: 0.45, legato: 1, late: 0.01 },
    rhodes: { inst: 'rhodes', oct: 0, g: 0.85, pan: 0.12, send: 0.3, late: 0.018 }, vibes: { inst: 'celesta', oct: 0, g: 0.75, pan: 0.3, send: 0.4, late: 0.012 }, violin: { inst: 'violin', oct: 0, g: 0.52, pan: -0.25, send: 0.4, orn: 0.3, late: 0.03 }, viola: { inst: 'violin', oct: -12, g: 0.55, pan: -0.2, send: 0.4, late: 0.02 }, felt: { inst: 'felt', oct: 0, g: 0.9, pan: -0.1, send: 0.25, late: 0.015 },
    reed: { inst: 'reed', oct: 0, g: 0.45, pan: 0.25, send: 0.35, orn: 0.4, late: 0.01 }, whistle: { inst: 'whistle', oct: 0, g: 0.42, pan: 0.1, send: 0.5, orn: 0.3, late: 0.03 }, horn: { inst: 'horn', oct: -12, g: 0.66, pan: 0.2, send: 0.4 },
  },
  parts: [
    { id: 'walk', role: 'bass', inst: 'bass', lo: 31, pat: 'R _ 5 _ 3 _ | R _ 3 _ a _', alts: ['R _ 8 _ a _', 'R _ u _ 3 a'], cell: 1, send: 0.08, when: { w: 0.98, x: 0.5 } },
    { id: 'two', role: 'bass', inst: 'bass', lo: 31, pat: 'R _ _ _ - - | R _ _ - a _', cell: 1, send: 0.1, when: { b: 0.7 } },
    { id: 'comp', role: 'arp', inst: 'rhodes', n: 4, lo: 55, hi: 74, pat: '- - - 0+1+2+3 - - | - 0+1+2+3 - - - 1+2+3', alts: ['- 0+1+2+3 - - 1+2+3 -', '- - - 0+1+2+3 - 0+1+2+3'], cell: 1, ring: 1.8, vel: 0.42, pan: -0.25, send: 0.25, when: { b: 0.32, w: 0.42 } },
    { id: 'koto', role: 'arp', inst: 'koto', n: 3, lo: 58, hi: 77, pat: '- - 0+1+2 - 0+1+2 -', cell: 1, ring: 2, vel: 0.42, pan: 0.36, send: 0.4, when: { b: 0.35, w: 0.35 } },
    { id: 'left', role: 'arp', inst: 'piano', n: 4, lo: 53, hi: 72, pat: '0+1+2+3 - - - - - | - - 1+2+3 - - -', cell: 1, ring: 4, vel: 0.36, pan: 0.2, send: 0.3, when: { b: 0.46, turn: [2, 1] } },
    { id: 'kit', role: 'perc', hits: { swish: 'x...x.|x...x.', brush: '..x..o|..x.,o' }, cell: 1, fill: { brush: '..xoxx' }, fillEvery: 8, pan: 0.1, send: 0.15, when: { b: 0.26, w: 0.6 } },
    { id: 'cym', role: 'perc', hits: { ride: 'x.xox.|x.x.xo' }, cell: 1, pan: 0.25, send: 0.15, when: { w: 0.6, min: 0.2 } },
    { id: 'sticks', role: 'perc', hits: { sn: '.,..,.|..,..x', rim: '..x...|....x.', hat: '..x...' }, cell: 1, fill: { sn: '.xx.xx' }, fills: [{ sn: 'x,xx,x' }, { tom_h: '..x.x.', tom_l: '.....x' }], fillEvery: 8, pan: -0.05, send: 0.18, when: { w: 0.68, min: 0.42 } },
    { id: 'umbrellas', role: 'perc', hits: { clave: '...x..|.o....|...x.o|......', shaker: 'o,xo,x' }, cell: 1, pan: -0.4, send: 0.25, when: { w: 0.32, min: 0.5 } },
    { id: 'neons', role: 'perc', hits: {}, cell: 1, into: 'H', pan: 0.3, send: 0.35, when: { w: 0.51, min: 0.1, b: 0.14 } },
    { id: 'stride', role: 'arp', inst: 'piano', n: 4, lo: 55, hi: 76, pat: '- 0+2 1+3 - 0+2 1+3 | - 0+2 - 1+3 - 0+2', cell: 1, ring: 0.8, vel: 0.44, pan: 0.3, send: 0.2, when: { w: 0.5, min: 0.62 } },
    { id: 'kick', role: 'perc', hits: { bd: 'x.....|x...,.' }, cell: 1, send: 0.1, when: { w: 0.57, min: 0.3 } },
    { id: 'drip', role: 'perc', hits: { wood_hi: '...o..|......|.....o|......', drip_hi: '......|..o...|......|....o.' }, cell: 1, pan: 0.45, send: 0.45, when: { b: 0.24, w: 0.28 } },
    { id: 'pad', role: 'pad', inst: 'strings', n: 4, lo: 51, hi: 72, send: 0.4, when: { b: 0.14, w: 0.24, d: 0.35, x: 0.4, night: 1.7 } },
    { id: 'neon', role: 'arp', inst: 'vibes', n: 4, lo: 65, hi: 84, pat: '- - - - - 3 | - - - - - - | - 2 - 1 - - | - - - - - -', cell: 1, ring: 6, vel: 0.35, pan: 0.45, send: 0.6, when: { b: 0.34, w: 0.26, d: 0.5, night: 1.6 } },
    { id: 'traffic', role: 'arp', inst: 'spic', n: 3, lo: 55, hi: 72, pat: '0 - 1 2 - 1', cell: 1, ring: 1, vel: 0.6, pan: -0.35, send: 0.25, when: { w: 0.42, min: 0.65, x: 0.45 } },
    { id: 'tram', role: 'bass', inst: 'felt', lo: 31, pat: 'R 8 u 8 l 8 | R 8 5 8 u l', cell: 1, stac: true, send: 0.15, when: { x: 0.85 } },
    { id: 'chase', role: 'perc', hits: { kick: 'x..x..|x.x..x', brush: '..x.x.|.xx.xx', ride: 'xoxoxo', taiko: 'x.....|...x..', boom: 'x.....|......|......|......' }, cell: 1, fill: { brush: 'xxxxxx' }, fillEvery: 4, send: 0.2, when: { x: 0.8 } },
  ],
  sections: {
    I: { ch: 'Cm7 | F7 | Cm7 | F7' },
    A: {
      ch: 'Cm7 | F7 | Cm7 | F7 | Fm7 | Bb7 | Ebmaj7 | Dm7b5:2 G7:4', pu: 'c5 d5 b4 c5',
      mel: 'g5:4! f5 eb5 | a4:2 eb5 f5 d5 eb5 | bb5:4! g5:2 | a5:2 f5:2 c5:2 | ab5:3! g5 f5:2 | d5:3 f5 ab5:2 | g5:6 | f5:6',
      lines: { cnt: 'eb4:4 bb4:2 | a4:6 | g4:4 bb4:2 | a4:4 eb4:2 | ab4:4 c5:2 | ab4:4 f4:2 | bb4:4 d5:2 | c5:2 b4:4' },
    },
    A2: {
      ch: 'Cm7 | F7 | Cm7 | F7 | Fm7 | G7b9 | Cm6 | Cm6', pu: 'c5 d5 b4 c5',
      mel: 'g5:4! f5 eb5 | a4:2 eb5 f5 d5 eb5 | c6:4! bb5 g5 | a5:2 f5:2 c5:2 | ab5:3 g5 f5 eb5 | d5:2 ab5:2 b4:2 | c5:6 | -:6',
      lines: { cnt: 'eb4:4 bb4:2 | a4:6 | bb4:4 eb4:2 | a4:4 c5:2 | c5:4 ab4:2 | b4:4 f4:2 | eb4:4 g4:2 | a4:6' },
    },
    B: {
      ch: 'Fm7 | Bb7 | Ebmaj7 | Abmaj7 | Dm7b5 | G7 | Cm7 | C7', scale: ['c', 'harmonic'],
      mel: 'c6:3! ab5 f5:2 | d6:3! c6 bb5:2 | bb5:3 g5 eb5:2 | c5:2 eb5:2 g5:2 | ab5:3 f5 d5:2 | b4:2 d5:2 f5:2 | eb5:4 g5:2 | bb5:4 e5:2',
      lines: { cnt: 'ab4:4 c5:2 | ab4:4 f4:2 | g4:4 bb4:2 | c5:4 g4:2 | f4:4 c5:2 | b4:4 g4:2 | g4:4 bb4:2 | g4:4 bb4:2' },
    },
    B2: {
      ch: 'Fm7 | Bb7 | Ebmaj7 | Abmaj7 | Dm7b5 | G7 | Cm6 | G7', scale: ['c', 'harmonic'],
      mel: 'c6:3! ab5 f5:2 | d6:3 f6 d6:2 | eb6:4! bb5:2 | g5:4 c6:2 | ab5:2 g5 f5 d5:2 | b4:2 d5:2 g5:2 | eb5:3 d5 c5:2 | d5:6',
      lines: { cnt: 'ab4:4 eb5:2 | f5:4 ab4:2 | g4:4 d5:2 | c5:4 eb5:2 | c5:4 f4:2 | f4:4 b4:2 | a4:4 g4:2 | b4:6' },
    },
    C: {
      ch: 'Cm7 | Cm7 | Fm7 | Fm7 | Abmaj7 | G7 | Cm6 | G7', scale: ['c', 'melodic'],
      mel: 'eb5 g5 bb5! g5 eb5 c5 | d5 eb5 g5:4 | ab5 c6 eb6! c6 ab5 f5 | g5 ab5 c6:4 | eb6:2! c6 ab5 g5 eb5 | d5 f5 ab5 b5 d6:2 | c6:3 a5 g5:2 | f5 d5 b4 g4 b4 d5',
      lines: { cnt: 'g4:4 eb4:2 | bb4:6 | ab4:4 c5:2 | eb5:6 | c5:4 g4:2 | f4:4 b4:2 | a4:4 eb4:2 | f4:6' },
    },
    /** Every sign in the street comes on, one after another. */
    H: {
      ch: 'Abmaj7 | Bb7 | Gm7 | Cm7 | Fm7 | Bb7 | Ebmaj7 | Dm7b5:2 G7:4', scale: ['eb', 'major'], pu: 'c5 d5 b4 c5', dyn: 1.04,
      mel: 'c6:4! bb5 g5 | f5:3 ab5 d6:2 | d6:3 bb5 g5:2 | g5:4 eb5:2 | ab5:2 c6 eb6 c6:2 | d6:3 c6 ab5:2 | g5:4 bb5:2 | ab5:6',
      lines: { cnt: 'eb4:4 g4:2 | d4:4 f4:2 | f4:4 bb4:2 | bb4:4 g4:2 | eb4:4 ab4:2 | f4:4 ab4:2 | bb4:4 d5:2 | c5:2 f4:4' },
    },
    H2: {
      ch: 'Abmaj7 | Bb7 | G7/B | Cm7 | Fm7 | G7b9 | Cm6 | Cm6', scale: ['eb', 'major'], pu: 'c5 d5 b4 c5', dyn: 1.07,
      mel: 'c6:4! eb6:2 | f6:3! d6 bb5:2 | d6:3 b5 g5:2 | eb6:4! bb5:2 | c6:2 ab5 c6 eb6:2 | d6:2 b5:2 ab5:2 | g5:3 a5 eb5:2 | c5:6',
      lines: { cnt: 'ab4:4 c5:2 | d5:4 ab4:2 | f4:4 b4:2 | g4:4 bb4:2 | eb5:4 ab4:2 | f4:4 b4:2 | eb4:4 g4:2 | a4:6' },
    },
    S: { ch: 'Abmaj7 | Ebmaj7 | Fm7 | Cm7 | Abmaj7 | Bb7 | G7sus | G7sus', mel: 'c6:6 | bb5:4 g5:2 | ab5:6 | g5:6 | eb6:4 c6:2 | d6:6 | c6:6 | -:6' },
    X: {
      ch: 'Cm | Cm | Ab7 | G7 | Cm | Fm | Ab7 | G7', scale: ['c', 'harmonic'],
      mel: 'c5:2! d5:2 b4:2 | c5:2 g5:4! | gb5:4 eb5:2 | f5:4 d5:2 | eb5:2 g5:2 c6:2! | ab5:4 f5:2 | gb5:2 eb5:2 c5:2 | b4:4 d5:2',
      lines: { cnt: 'g4:6 | eb4:4 c5:2 | c5:6 | b4:6 | g4:6 | c5:4 f4:2 | ab4:6 | f4:4 g4:2' },
    },
    X2: {
      ch: 'Cm | Fm | Dm7b5 | G7 | Cm | Ab | Fm | G7', scale: ['c', 'harmonic'],
      mel: 'g5 ab5 f#5 g5 c6:2! | ab5 c6 ab5 f5 c5:2 | d5 f5 ab5 c6 d6:2! | b5:4 g5:2 | eb6:3 d6 c6:2 | c6 bb5 ab5 g5 eb5:2 | f5 ab5 g5 f5 eb5 d5 | b4 d5 g5:4',
      lines: { cnt: 'eb5:6 | c5:6 | ab4:6 | f4:4 b4:2 | g4:6 | eb5:6 | c5:4 ab4:2 | b4:6' },
    },
  },
  form: {
    build: 'I:- A:rhodes H:clar,rhodes=cnt I:- A2:piano B:vib B2:rhodes,viola=cnt H2:vib,viola=cnt I:- C:piano A:whistle A2:rhodes H:piano,vib=cnt C:vib',
    wave: 'A:rhodes,viola=cnt H:clar,vib,viola=cnt H2:ens,clar,rhodes=cnt A2:violin,vib/h B:clar,viola=cnt B2:vib,viola=cnt C:piano H:ens,piano,horn=cnt H2:ens,clar,horn=cnt A:reed,viola=cnt A2:clar,violin/h C:vib B:piano,viola=cnt B2:violin,clar/h H^2:ens,vib,horn=cnt H2^2:ens,clar,piano,horn=cnt C:violin A:whistle,vib=cnt',
    boss: 'X:horn,viola=cnt X2:violin,horn=cnt C:felt,horn=cnt X:reed,horn,viola=cnt X2:rhodes,violin,horn=cnt X^1:ens,horn,viola=cnt X2^1:ens,rhodes/h,horn=cnt', draft: 'S:vibes S:rhodes',
  },
};
