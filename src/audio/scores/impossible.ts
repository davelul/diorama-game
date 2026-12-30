/** Shelf III. Things that should not fit in a cabinet. (The Workshop lives in theme.ts, next to its theme.) */
import type { SceneScore } from './types';

/** The Forge: E minor in five, three steps and two hammer blows. The tune is a work song for low brass. */
export const FORGE: SceneScore = {
  id: 'forge', title: 'Smia', key: 'e', scale: 'aeolian', bpm: 136, bar: 10, accents: [1, 0.5, 0.65, 0.5, 0.7, 0.5, 0.92, 0.5, 0.72, 0.55], room: 'hall', wet: 0.7, g: 0.869, tempo: { build: 0.84, wave: 1, boss: 1.14 }, safe: 'e g a b d', sig: { inst: 'dulcimer', oct: 0, orn: 0.3 },
  leads: {
    brass: { inst: 'brass', oct: 0, g: 0.62, pan: 0.12, send: 0.35 }, ens: { inst: 'ens', oct: 12, g: 0.70, pan: -0.15, send: 0.4, legato: 1 }, piano: { inst: 'piano', oct: 0, g: 0.9, pan: 0.05, send: 0.3 },
    horn: { inst: 'horn', oct: 0, g: 0.75, pan: 0.15, send: 0.45 }, low: { inst: 'horn', oct: -12, g: 0.75, pan: -0.15, send: 0.4 }, viola: { inst: 'violin', oct: 0, g: 0.55, pan: -0.25, send: 0.4 }, violin: { inst: 'violin', oct: 12, g: 0.5, pan: 0.25, send: 0.4 }, dulc: { inst: 'dulcimer', oct: 0, g: 0.8, pan: -0.3, send: 0.3, orn: 0.2 },
    felt: { inst: 'felt', oct: 0, g: 0.9, pan: 0.1, send: 0.25 }, tongue: { inst: 'tongue', oct: 0, g: 0.9, pan: 0.25, send: 0.4 }, choir: { inst: 'choir', oct: 0, g: 0.5, send: 0.55 }, bell: { inst: 'glock', oct: 24, g: 0.45, pan: 0.35, send: 0.5 },
  },
  parts: [
    { id: 'ember', role: 'drone', inst: 'bowbass', notes: 'e2 b2', every: 4, send: 0.3, when: { b: 0.36, w: 0.26, d: 0.36, x: 0.25, out: 'H H2' } },
    { id: 'heat', role: 'pad', inst: 'strings', n: 3, lo: 47, hi: 66, send: 0.4, when: { b: 0.24, w: 0.26, d: 0.36, x: 0.36, night: 1.3 } },
    { id: 'coals', role: 'arp', inst: 'tongue', n: 4, lo: 52, hi: 74, pat: '0 - 1 - 2 - 3 - 2 - | 0 - 2 - 1 - 4 - 3 -', cell: 1, ring: 6, vel: 0.45, pan: 0.3, send: 0.4, when: { b: 0.58, w: 0.28 } },
    { id: 'dulc', role: 'arp', inst: 'dulcimer', n: 3, lo: 52, hi: 71, pat: '0 1 2 0 1 2 0 1 2 1', cell: 1, ring: 2, vel: 0.5, pan: -0.35, send: 0.3, when: { b: 0.3, w: 0.46, turn: [2, 1], out: 'H H2' } },
    { id: 'keys', role: 'arp', inst: 'piano', n: 4, lo: 48, hi: 70, pat: 'R 2 3 4 3 2 R 2 4 3', cell: 1, ring: 3, vel: 0.46, pan: -0.2, send: 0.25, when: { b: 0.42, w: 0.5, in: 'H H2' } },
    { id: 'bass', role: 'bass', inst: 'ebass', lo: 28, pat: 'R _ - R - R 5 _ 8 _ | R _ - R - R 5 _ a _', alts: ['R _ R R - R 8 5 a _'], cell: 1, send: 0.06, when: { w: 0.95 } },
    { id: 'low5', role: 'bass', inst: 'felt', lo: 28, pat: 'R _ _ _ _ _ 5 _ _ _ ', cell: 1, send: 0.2, when: { b: 0.6 } },
    { id: 'anvil', role: 'perc', hits: { anvil_hi: '......x.o.|......x...', anvil_lo: '..........|........x.' }, cell: 1, pan: 0.4, send: 0.4, when: { b: 0.2, w: 0.46 } },
    { id: 'sledge', role: 'perc', hits: { taiko: 'X..x..X...|X..x..X.x.', bodhran_t: '.oo.oo.o.o' }, cell: 1, fill: { taiko: 'X..x.xX.Xx' }, fills: [{ taiko: 'X.x.x.XxXx' }], fillEvery: 4, send: 0.3, when: { w: 0.62, min: 0.1 } },
    { id: 'mill', role: 'perc', hits: { bd: 'X..o..X...|X..o..X.o.', sn: '....x...X.|....x...X,', hat: 'x,o,o,x,o,' }, cell: 1, fill: { sn: '....x.xxXx' }, fills: [{ tom_h: '......xx..', tom_l: '........xx' }], fillEvery: 8, pan: 0.05, send: 0.15, when: { w: 0.74, min: 0.38 } },
    { id: 'chain', role: 'perc', hits: { shaker: 'o,o,o,o,o,', tin: '....o....o|..o.....o.' }, cell: 1, pan: -0.4, send: 0.2, when: { w: 0.38, min: 0.25 } },
    { id: 'bellows', role: 'perc', hits: {}, cell: 1, into: 'H', pan: -0.2, send: 0.35, when: { w: 0.63, min: 0.1 } },
    { id: 'stab', role: 'arp', inst: 'brass', n: 3, lo: 52, hi: 69, pat: '0+1+2 - - - - - 0+1+2 - - - | - - - 0+1+2 - - 0+1+2 - - -', cell: 1, ring: 0.7, vel: 0.5, pan: 0.25, send: 0.3, when: { w: 0.3, min: 0.55, in: 'H H2 A2' } },
    { id: 'piston', role: 'arp', inst: 'spic', n: 3, lo: 52, hi: 69, pat: '0 0 1 0 0 2 0 1 0 2', cell: 1, ring: 1, vel: 0.64, pan: 0.35, send: 0.25, when: { w: 0.55, min: 0.5, x: 0.45 } },
    { id: 'spark', role: 'arp', inst: 'glock', n: 3, lo: 76, hi: 95, pat: '- - - - 2 | - - - 0 - | - - - - - | - 1 - - -', cell: 2, ring: 8, vel: 0.35, pan: 0.5, send: 0.6, when: { b: 0.3, w: 0.24, d: 0.45, night: 1.4 } },
    { id: 'engine', role: 'bass', inst: 'bass', lo: 28, pat: 'R R u R l R 5 R 8 l | R R u R l R 5 8 u l', cell: 1, stac: true, send: 0.1, when: { x: 1 } },
    { id: 'engine2', role: 'bass', inst: 'horn', lo: 40, pat: 'R _ _ _ _ _ 5 _ _ _', cell: 1, send: 0.4, when: { x: 0.4 } },
    { id: 'forge', role: 'perc', hits: { taiko: 'X..X..X.X.|X..X.xX.XX', anvil_lo: '......x.x.', anvil_hi: 'x..x......|x..x....x.', bodhran_t: 'oooooooooo', boom: 'x.........|..........' }, cell: 1, fill: { taiko: 'XxxXxxXXXX' }, fillEvery: 4, send: 0.35, when: { x: 0.7 } },
  ],
  sections: {
    I: { ch: 'E5 | C/E | D/E | E5' },
    A: {
      ch: 'Em | Em | C | D | Em | G | Am | B7',
      mel: 'e4 f#4 d4 e4 b4:6! | b4:3 a4:3 g4:4 | g4 a4 f#4 g4 e5:6! | d5:3 a4:3 f#4:4 | e5:3! d5:3 b4:4 | d5:3 b4:3 g4:4 | c5:3 b4:3 a4:4 | b4:6 d#5:4',
      lines: { cnt: 'g4:6 e4:4 | g4:6 e4:4 | c4:6 g4:4 | f#4:6 a4:4 | b4:6 g4:4 | b4:6 d4:4 | e4:6 c4:4 | f#4:6 a4:4' },
    },
    A2: {
      ch: 'Em | D/E | C | G/B | Am | C | F | Em',
      mel: 'e4 f#4 d4 e4 b4:6! | d5:6 a4:4 | g4 a4 f#4 g4 e5:6! | d5:6 b4:4 | c5:3 e5:3 a5:4! | g5:6 e5:4 | f5:6 a4:4 | e5:6 b4:4',
      lines: { cnt: 'g4:10 | f#4:6 d4:4 | e4:6 c5:4 | b4:6 g4:4 | e4:6 c5:4 | e4:6 g4:4 | c5:6 f4:4 | g4:10' },
    },
    B: {
      ch: 'C | G/B | Am7 | Em | C | D | Em | Em',
      mel: 'e5:6! g5:4 | d5:6 b4:4 | c5:6 a4:4 | b4:6 e5:4 | g5:6! e5:4 | a5:6 f#5:4 | g5:3 f#5:3 e5:4 | b4:10',
      lines: { cnt: 'g4:6 c5:4 | g4:10 | e4:6 g4:4 | g4:10 | c5:6 g4:4 | f#4:6 a4:4 | b4:10 | e4:6 g4:4' },
    },
    /** The door of the furnace, and everybody lifting at once. */
    H: {
      ch: 'C | D | Bm7 | Em | Am | G/B | C:6 D:4 | B7sus:6 D:4', pu: 'e4 f#4 d4 e4', dyn: 1.06,
      mel: 'e5:6! d5:2 b4:2 | d5:3 a4:3 f#4:4 | d5:3 b4:3 f#5:4 | e5:6 b4:4 | c5:3 e5:3 a5:4! | g5:6 d5:4 | e5:3 g5:3 f#5:2 a5:2 | f#5:10',
      lines: { cnt: 'g4:6 e4:4 | f#4:6 d4:4 | f#4:6 a4:4 | g4:10 | e4:6 c5:4 | b4:6 g4:4 | g4:6 a4:4 | e4:6 a3:4' },
    },
    H2: {
      ch: 'C | D | B7/D# | Em | Am | G/B | C:6 D:4 | Em', pu: 'e4 f#4 d4 e4', dyn: 1.1,
      mel: 'e5:6! g5:4 | a5:6! f#5:4 | d#5:3 f#5:3 b5:4 | g5:6! e5:4 | a5:3 g5:3 e5:2 c5:2 | b4:3 d5:3 g5:4 | e5:3 c5:3 d5:2 f#5:2 | e5:10',
      lines: { cnt: 'c5:6 e4:4 | f#4:6 d5:4 | b4:6 d#5:4 | b4:10 | c5:6 a4:4 | g4:6 b4:4 | g4:6 a4:4 | b4:10' },
    },
    S: { ch: 'Cmaj7 | D | Em | Bm7 | Cmaj7 | Am7 | B7sus | B7sus', mel: 'b4:10 | a4:6 f#4:4 | g4:10 | d5:10 | e5:6 b4:4 | g4:10 | a4:10 | -:10' },
    X: {
      ch: 'Em | F | Em | F | G | F | Em | B7', scale: ['e', 'phrygian'],
      mel: 'e5:6! g5:4 | f5:6 c5:4 | e5:6 b5:4! | a5:6 f5:4 | g5:6 d5:4 | f5:6 a5:4 | e5:10 | d#5:6 f#5:4',
      lines: { cnt: 'g4:10 | a4:10 | b4:6 g4:4 | c5:10 | b4:10 | a4:6 c5:4 | g4:6 b4:4 | a4:6 b4:4' },
    },
    X2: {
      ch: 'Em | Em | Am | F | C | G/B | Am | B7', scale: ['e', 'phrygian'],
      mel: 'e4 f4 d4 e4 b4:6! | e5 f5 d5 e5 b5:6! | c6:6 a5:4 | a5:3 g5:3 f5:4 | g5:6 e5:4 | d5:3 g5:3 b5:4 | c6:3 b5:3 a5:4 | b5:6 d#5:4',
      lines: { cnt: 'g4:10 | b4:6 g4:4 | e4:6 c5:4 | c5:10 | c5:6 g4:4 | b4:10 | e5:6 c5:4 | f#4:6 a4:4' },
    },
  },
  form: {
    build: 'I:- A:tongue H:horn,viola=cnt I:- A2:felt B:viola H2:piano,viola=cnt I:- A:horn B:dulc,viola=cnt H:dulc,horn=cnt',
    wave: 'A:horn,viola=cnt H:brass,ens,low=cnt H2:brass,ens,low=cnt B:violin,viola=cnt A2:horn,low/h A:dulc,viola=cnt H:ens,piano,horn=cnt H2:ens,brass,horn=cnt B:choir,horn=cnt A2:viola,violin A:low,horn H^2:brass,ens,low=cnt H2^2:brass,ens,violin/h,low=cnt B:horn,violin/h A2:tongue,horn=cnt',
    boss: 'X:low,viola=cnt X2:horn,violin,viola=cnt X:choir,low,horn=cnt X2:dulc,violin,horn=cnt X^1:ens,low,viola=cnt X2^1:ens,horn=cnt', draft: 'S:felt S:tongue',
  },
};

/** The Aquarium: A-flat lydian, now and then leaning into whole tones, as if the glass bent it. */
export const AQUARIUM: SceneScore = {
  id: 'aquarium', title: 'Akvariet', key: 'ab', scale: 'lydian', bpm: 58, bar: 6, accents: [1, 0.5, 0.65, 0.5, 0.75, 0.55], room: 'hall', wet: 1.2, g: 0.547, tempo: { build: 0.95, wave: 1.18, boss: 1.65 }, safe: 'bb c eb f g', sig: { inst: 'glass' },
  leads: {
    vib: { inst: 'vibes', oct: 0, g: 0.95, pan: 0.2, send: 0.5 }, piano: { inst: 'piano', oct: 0, g: 0.9, pan: 0.05, send: 0.5 }, ens: { inst: 'ens', oct: 0, g: 0.75, pan: -0.1, send: 0.6, legato: 1 }, aah: { inst: 'aah', oct: 0, g: 0.62, pan: 0.1, send: 0.65, legato: 1 },
    tongue: { inst: 'tongue', oct: 0, g: 1.06, pan: 0.1, send: 0.55 }, glass: { inst: 'glass', oct: 0, g: 0.69, pan: -0.15, send: 0.65 }, harp: { inst: 'harp', oct: 0, g: 0.9, pan: -0.3, send: 0.5 }, celesta: { inst: 'celesta', oct: 12, g: 0.81, pan: 0.25, send: 0.6 }, choir: { inst: 'choir', oct: 0, g: 0.56, send: 0.7 }, viola: { inst: 'violin', oct: 0, g: 0.5, pan: -0.2, send: 0.6 },
    mbox: { inst: 'mbox', oct: 12, g: 0.9, pan: 0.2, send: 0.55 }, horn: { inst: 'horn', oct: 0, g: 0.67, pan: 0.15, send: 0.6 }, flute: { inst: 'flute', oct: 0, g: 0.62, pan: 0.2, send: 0.6 }, bell: { inst: 'bell', oct: 0, g: 0.45, pan: 0.4, send: 0.8 },
  },
  parts: [
    { id: 'tide', role: 'pad', inst: 'glass', n: 3, lo: 58, hi: 79, pan: 0.1, send: 0.65, when: { b: 0.4, w: 0.32, d: 0.45, x: 0.2 } },
    { id: 'deep', role: 'pad', inst: 'strings', n: 3, lo: 48, hi: 67, pan: -0.1, send: 0.5, when: { b: 0.22, w: 0.32, x: 0.42 } },
    { id: 'whale', role: 'bass', inst: 'bowbass', lo: 32, pat: 'R _ _ _ _ _', cell: 1, send: 0.35, when: { b: 0.32, w: 0.28, d: 0.25, x: 0.35 } },
    { id: 'harp', role: 'arp', inst: 'harp', n: 4, lo: 51, hi: 75, pat: 'R 0 1 2 3 4 5 6 5 4 3 2 | R 0 1 3 2 4 3 5 4 6 5 7', cell: 0.5, ring: 8, vel: 0.4, pan: -0.35, send: 0.55, when: { b: 0.5, w: 0.44, turn: [2, 0], out: 'H H2' } },
    { id: 'harp2', role: 'arp', inst: 'tongue', n: 4, lo: 51, hi: 75, pat: 'R - 1 - 2 3 | - 1 - 3 2 -', cell: 1, ring: 8, vel: 0.4, pan: -0.3, send: 0.55, when: { b: 0.5, w: 0.44, turn: [2, 1], out: 'H H2' } },
    { id: 'keys', role: 'arp', inst: 'piano', n: 4, lo: 53, hi: 77, pat: 'R 2 3 4 5 4 | R 2 3 5 4 3', cell: 1, ring: 5, vel: 0.42, pan: -0.15, send: 0.5, when: { b: 0.56, w: 0.6, in: 'H H2' } },
    { id: 'bubbles', role: 'arp', inst: 'bubble', n: 4, lo: 65, hi: 91, pat: '- - - - - - 1 - 3 - - - | - - - - - - - - - - - - | - - 0 - 2 3 5 - - - - - | - - - - - - - - - 2 - -', cell: 0.5, vel: 0.55, pan: 0.45, send: 0.6, when: { b: 0.5, w: 0.4, d: 0.45, x: 0.3 } },
    { id: 'bass', role: 'bass', inst: 'ebass', lo: 32, pat: 'R _ _ 5 _ _ | R _ _ _ 8 a', cell: 1, send: 0.1, when: { w: 0.66 } },
    { id: 'jelly', role: 'arp', inst: 'vibes', n: 4, lo: 62, hi: 82, pat: '0 2 1 3 2 1 3 2 0 2 1 3', cell: 0.5, ring: 3, vel: 0.36, pan: 0.35, send: 0.55, when: { w: 0.42, min: 0.5, x: 0.35 } },
    { id: 'pulse', role: 'perc', hits: { bd: 'X..o..|X...o.', rim: '..x..o|..x...', seeds: 'oo,oo,' }, cell: 1, fill: { rim: '..x.xo' }, fillEvery: 8, pan: -0.1, send: 0.35, when: { w: 0.68, min: 0.2 } },
    { id: 'current', role: 'perc', hits: { sn: '....x.|....x,', hat: 'x,xx,o' }, cell: 1, fill: { sn: '..x.xx', tom_l: '...x..' }, fillEvery: 8, pan: 0.06, send: 0.4, when: { w: 0.54, min: 0.5 } },
    { id: 'pebbles', role: 'perc', hits: { drip_lo: 'x...o.|..o...', drip_hi: '...o..|o...o.', wood_lo: '....o.|......' }, cell: 1, pan: 0.4, send: 0.5, when: { b: 0.2, w: 0.42 } },
    { id: 'surface', role: 'perc', hits: {}, cell: 1, into: 'H', pan: 0.1, send: 0.55, when: { w: 0.57, min: 0.05 } },
    { id: 'press', role: 'arp', inst: 'spic', n: 3, lo: 53, hi: 70, pat: '0 1 2 0 1 2 | 0 2 1 0 2 1', cell: 1, ring: 1, vel: 0.6, pan: 0.3, send: 0.4, when: { w: 0.45, min: 0.62, x: 0.5 } },
    { id: 'choir', role: 'pad', inst: 'choir', n: 3, lo: 56, hi: 75, send: 0.7, when: { b: 0.12, w: 0.2, x: 0.45, d: 0.3, night: 1.7 } },
    { id: 'abyss', role: 'bass', inst: 'bass', lo: 29, pat: 'R u l R 5 l | R u l R 8 5', cell: 1, send: 0.15, when: { x: 1 } },
    { id: 'abyssdrum', role: 'perc', hits: { taiko: 'X..x..|X.x..x', shaker: 'oooooo', drip_lo: '..x...|....x.', boom: 'x.....|......' }, cell: 1, fill: { taiko: 'X.xXxX' }, fillEvery: 4, send: 0.45, when: { x: 0.72 } },
  ],
  sections: {
    I: { ch: 'Abmaj7 | Bb/Ab | Abmaj7 | Bb/Ab' },
    A: {
      ch: 'Abmaj7 | Bb/Ab | Abmaj7 | Eb/G | Fm9 | Cm7 | Dbmaj7 | Bb/Ab',
      mel: 'ab4 bb4 g4 ab4 eb5:2! | d5:4 bb4:2 | ab4 bb4 g4 ab4 g5:2! | eb5:4 bb4:2 | c5:4 g5:2 | g5:2 eb5:4 | f5:4 c5:2 | d5:6',
      lines: { cnt: 'c4:6 | f4:6 | c5:4 g4:2 | g4:6 | ab4:6 | bb4:4 g4:2 | ab4:6 | f4:4 bb4:2' },
    },
    A2: {
      ch: 'Abmaj7 | Bb/Ab | Cm7 | Eb/G | Fm9 | Bb7sus | Abmaj7 | Abmaj7',
      mel: 'ab4 bb4 g4 ab4 eb5:2! | f5:4 d5:2 | g5 ab5 f5 g5 eb5:2 | bb5:4! g5:2 | ab5:4 c5:2 | eb5:2 f5:4 | g5:6 | eb5:6',
      lines: { cnt: 'c4:4 g4:2 | bb4:6 | c5:6 | eb5:4 bb4:2 | f4:4 ab4:2 | ab4:6 | c5:6 | g4:6' },
    },
    B: {
      ch: 'Abmaj7 | Abaug | Fm9 | Fm9 | Dbmaj7 | Eb/Db | Cm7 | Bb/Ab',
      mel: 'c5:2 eb5:2 g5:2! | e5:6 | f5:4 g5:2 | c5:6 | ab5:4! f5:2 | g5:4 bb4:2 | eb5:4 g5:2 | d5:6',
      lines: { cnt: 'g4:6 | c5:6 | ab4:6 | eb4:4 ab4:2 | f4:4 c5:2 | bb4:6 | g4:6 | f4:6' },
    },
    /** Up through the green light, and for one bar the head is above water. */
    H: {
      ch: 'Abmaj7 | Bb/Ab | Gm7 | Cm7 | Fm9 | Eb/G | Dbmaj7 | Bb7sus', scale: ['eb', 'major'], pu: 'ab4 bb4 g4 ab4', dyn: 1.05,
      mel: 'ab5:3! g5 eb5:2 | f5:4 d5:2 | d5:2 f5:2 bb5:2 | g5:4 eb5:2 | c5:2 eb5 f5 ab5:2 | g5:4 bb5:2 | c6:4! ab5:2 | f5:6',
      lines: { cnt: 'c5:4 g4:2 | bb4:6 | bb4:4 f4:2 | eb4:4 bb4:2 | ab4:6 | bb4:4 eb5:2 | f4:4 c5:2 | f4:2 eb4:4' },
    },
    H2: {
      ch: 'Abmaj7 | Bb/Ab | Gm7 | Cm7 | Fm9 | Bb7sus | Abmaj7 | Abmaj7', scale: ['eb', 'major'], pu: 'ab4 bb4 g4 ab4', dyn: 1.08,
      mel: 'ab5:3! bb5 c6:2 | d6:4! bb5:2 | d6:3 c6 bb5:2 | c6:4 g5:2 | ab5:3 g5 f5:2 | eb5:2 f5:2 bb5:2 | g5:4 eb5:2 | c5:6',
      lines: { cnt: 'eb5:4 c5:2 | d5:4 f4:2 | f4:4 d5:2 | eb5:4 bb4:2 | c5:4 ab4:2 | ab4:6 | c5:4 g4:2 | eb4:6' },
    },
    S: { ch: 'Abmaj7 | Bb/Ab | Dbmaj7 | Cm7 | Fm9 | Dbmaj7 | Bb7sus | Bb7sus', mel: 'g5:6 | f5:4 d5:2 | c5:6 | eb5:6 | ab5:6 | f5:6 | eb5:6 | -:6' },
    X: {
      ch: 'Fm | Fm | Db | C7 | Fm | Bbm | Db | C7', scale: ['f', 'harmonic'],
      mel: 'f4:2! g4:2 e4:2 | f4:2 c5:4! | db5:4 ab4:2 | c5:2 bb4:2 g4:2 | ab4:2 c5:2 f5:2! | db5:4 bb4:2 | ab4:4 f4:2 | g4:4 e4:2',
      lines: { cnt: 'c5:6 | ab4:4 f4:2 | f4:6 | e4:4 g4:2 | f4:6 | f4:4 db4:2 | db4:4 ab4:2 | bb4:4 c5:2' },
    },
    X2: {
      ch: 'Fm | Abaug | Db | Gm7b5 | Fm/Ab | Bbm | Gm7b5 | C7', scale: ['f', 'harmonic'],
      mel: 'f5 g5 e5 f5 c6:2! | e5:4 c5:2 | f5:4 ab5:2 | bb5:4! g5:2 | c5:2 f5:2 ab5:2 | f5:4 db5:2 | bb4:2 db5:2 f5:2 | e5:4 g5:2',
      lines: { cnt: 'ab4:6 | ab4:6 | db5:6 | db5:4 bb4:2 | ab4:6 | bb4:6 | g4:6 | bb4:4 c5:2' },
    },
  },
  form: {
    build: 'I:- A:tongue H:piano,glass=cnt I:- B:glass A2:harp H2:vib,glass=cnt I:- A:choir B:celesta,glass=cnt A2:mbox H:harp,viola=cnt',
    wave: 'A:tongue,viola=cnt H:ens,vib,viola=cnt H2:ens,viola,horn=cnt A2:glass,tongue=cnt B:viola,choir=cnt A:mbox,viola=cnt H:piano,aah,viola=cnt H2:ens,aah,horn=cnt A2:flute,viola=cnt B:harp,glass=cnt A:choir,tongue A2:viola,flute/h H^2:ens,vib,horn=cnt H2^2:ens,aah,horn=cnt B:celesta,horn=cnt',
    boss: 'X:horn,viola=cnt X2:viola,horn=cnt X:choir,horn,viola=cnt X2:glass,flute,horn=cnt X^1:ens,horn,viola=cnt X2^1:ens,glass,horn=cnt', draft: 'S:glass S:tongue',
  },
};

/** Cloud Isles: A major with the third left open to the wind. Someone is whistling, and has nowhere to be. */
export const CLOUDS: SceneScore = {
  id: 'clouds', title: 'Skyøyene', key: 'a', scale: 'major', bpm: 92, bar: 8, accents: [1, 0.5, 0.68, 0.55, 0.84, 0.5, 0.7, 0.58], room: 'outdoors', wet: 1.1, g: 0.575, tempo: { build: 0.9, wave: 1.06, boss: 1.3 }, safe: 'a b c# e f#', sig: { inst: 'whistle', orn: 0.3 },
  leads: {
    piano: { inst: 'piano', oct: 0, g: 1.05, pan: 0.06, send: 0.35 }, ens: { inst: 'ens', oct: 0, g: 0.83, pan: -0.08, send: 0.45, legato: 1 }, aah: { inst: 'aah', oct: 0, g: 0.65, pan: 0.12, send: 0.55, legato: 1 },
    whistle: { inst: 'whistle', oct: 0, g: 0.73, pan: 0.1, send: 0.5, orn: 0.35, late: 0.015 }, flute: { inst: 'flute', oct: 0, g: 0.77, pan: 0.2, send: 0.5, orn: 0.35 }, harp: { inst: 'harp', oct: 0, g: 1.19, pan: -0.3, send: 0.45 }, choir: { inst: 'choir', oct: -12, g: 0.73, send: 0.65 }, celesta: { inst: 'celesta', oct: 0, g: 1.05, pan: 0.3, send: 0.5 }, violin: { inst: 'violin', oct: 0, g: 0.63, pan: -0.25, send: 0.5 }, viola: { inst: 'violin', oct: -12, g: 0.7, pan: -0.15, send: 0.5 },
    ocarina: { inst: 'ocarina', oct: 0, g: 0.77, pan: 0.15, send: 0.5, orn: 0.3 }, mbox: { inst: 'mbox', oct: 0, g: 1.19, pan: 0.2, send: 0.45 }, horn: { inst: 'horn', oct: -12, g: 0.84, pan: 0.2, send: 0.55 }, nylon: { inst: 'nylon', oct: -12, g: 1.26, pan: -0.2, send: 0.35 },
  },
  parts: [
    { id: 'harp', role: 'arp', inst: 'harp', n: 4, lo: 52, hi: 76, pat: 'R 1 2 3 4 3 2 1 | R 2 3 4 5 4 3 2', cell: 1, ring: 8, vel: 0.5, pan: -0.35, send: 0.45, when: { b: 0.62, w: 0.5, d: 0.4, out: 'H H2' } },
    { id: 'air', role: 'pad', inst: 'choir', n: 4, lo: 54, hi: 76, send: 0.65, when: { b: 0.22, w: 0.22, d: 0.4, x: 0.36, night: 1.4 } },
    { id: 'silk', role: 'pad', inst: 'strings', n: 3, lo: 52, hi: 71, pan: 0.1, send: 0.45, when: { b: 0.14, w: 0.28, x: 0.36 } },
    { id: 'keys', role: 'arp', inst: 'piano', n: 4, lo: 52, hi: 73, pat: '0+1+2+3 - - 2 - - 1+2+3 - | 0+1+2+3 - - 2 - 1+2+3 - 3', cell: 1, ring: 2.4, vel: 0.42, pan: -0.14, send: 0.3, when: { b: 0.4, w: 0.5, in: 'H H2 B' } },
    { id: 'nylon', role: 'arp', inst: 'nylon', n: 4, lo: 52, hi: 73, pat: 'R - 2 1 - 3 2 - | R - 2 3 - 1 2 1', cell: 1, ring: 3, vel: 0.5, pan: 0.3, send: 0.3, when: { w: 0.5, turn: [2, 1], out: 'H H2' } },
    { id: 'road', role: 'arp', inst: 'steel', n: 4, lo: 52, hi: 70, pat: 'D - d u - U d u | D - d u - U D U', cell: 1, ring: 1.6, vel: 0.52, pan: 0.32, send: 0.18, when: { b: 0.26, w: 0.46, in: 'H H2 A2' } },
    { id: 'bass', role: 'bass', inst: 'ebass', lo: 33, pat: 'R _ _ R - 5 8 _ | R _ _ R - 5 a _', alts: ['R _ R 5 8 _ 5 a', 'R - R _ 3 _ 5 a'], cell: 1, send: 0.06, when: { b: 0.24, w: 0.78 } },
    { id: 'step', role: 'perc', hits: { bodhran_d: 'o..,....|o..,.o..', brush: '..x...x.|..x..,x.', shaker: 'o,oxo,ox' }, cell: 1, fill: { brush: '..x.xxx.' }, fillEvery: 8, pan: 0.05, send: 0.2, when: { w: 0.52, min: 0.08 } },
    { id: 'kit', role: 'perc', hits: { bd: 'X..X....|X..x.X..', sn: '..X...X.|..X..,X,', hat: 'xoxoxoxo|xoxoxoo.', hat_o: '........|.......x' }, cell: 1, fill: { sn: '..X.xxXx' }, fills: [{ sn: '..X...x.', tom_h: '...xx...', tom_l: '.....x.x' }, { sn: '..X.X.XX', hat: 'x.......' }], fillEvery: 4, pan: 0.04, send: 0.14, when: { w: 0.81, min: 0.5 } },
    { id: 'kites', role: 'perc', hits: { triangle: '....o...|........', wood_hi: 'o..o..o.|..o..o..', tamb: '..x...x.' }, cell: 1, pan: 0.4, send: 0.3, when: { w: 0.32, min: 0.3 } },
    { id: 'gusts', role: 'perc', hits: {}, cell: 1, into: 'H B', pan: -0.2, send: 0.35, when: { w: 0.60, min: 0.1 } },
    { id: 'flock', role: 'arp', inst: 'spic', n: 4, lo: 57, hi: 78, pat: '0 1 2 3 1 2 3 2 | 0 1 2 3 2 3 2 1', cell: 1, ring: 1, vel: 0.56, pan: -0.38, send: 0.35, when: { w: 0.5, min: 0.62, x: 0.45 } },
    { id: 'sun', role: 'arp', inst: 'celesta', n: 4, lo: 73, hi: 95, pat: '- - - 3 | - - - - | - 2 - - | - - 1 -', cell: 2, ring: 8, vel: 0.35, pan: 0.5, send: 0.7, when: { b: 0.4, w: 0.26, d: 0.5, night: 1.3 } },
    { id: 'front', role: 'bass', inst: 'bass', lo: 30, pat: 'R - R u l R 5 - | R - R u l R 8 a', cell: 1, stac: true, send: 0.12, when: { x: 0.95 } },
    { id: 'thunder', role: 'perc', hits: { taiko: 'X..x..x.|X.xx..xx', shaker: 'oxoxoxox', bodhran_t: '..o..o..', boom: 'x.......|........' }, cell: 1, fill: { taiko: 'XxXxXXXX' }, fillEvery: 4, send: 0.4, when: { x: 0.75 } },
  ],
  sections: {
    I: { ch: 'Aadd9 | E/A | Dadd9/A | Aadd9' },
    A: {
      ch: 'Aadd9 | E/G# | F#m7 | Dadd9 | Aadd9/C# | Bm7 | E7sus | E',
      mel: 'a5 b5 g#5 a5 e6:4! | b5:3 g#5 e5:4 | a5 b5 g#5 a5 c#6:4! | f#5:6 a5:2 | e6:3! c#6 a5:4 | d6:3 b5 f#5:4 | e5 f#5 a5 b5 a5:4 | g#5:7 -:1',
      lines: { cnt: 'c#5:4 a4:4 | b4:8 | a4:4 c#5:4 | d5:4 a4:4 | c#5:8 | b4:4 d5:4 | a4:4 d5:4 | b4:8' },
    },
    A2: {
      ch: 'Aadd9 | E/G# | F#m7 | Dadd9 | Aadd9/C# | Dmaj7 | Bm7 E7 | Aadd9',
      mel: 'a5 b5 g#5 a5 e6:4! | e6:2 d6 b5 g#5:4 | a5 b5 g#5 a5 c#6:4 | d6:6! a5:2 | e6:4 c#6:4 | f#6:4! d6:4 | b5:2 d6:2 g#5:2 b5:2 | a5:7 -:1',
      lines: { cnt: 'c#5:8 | b4:4 e5:4 | c#5:4 a4:4 | a4:4 f#5:4 | c#5:4 e5:4 | a5:4 f#5:4 | d5:4 b4:4 | c#5:8' },
    },
    B: {
      ch: 'F#m7 | C#m7 | Dmaj7 | A/C# | Bm7 | E/G# | F#m7 | Dadd9 E',
      mel: 'c#6:6! a5:2 | b5:4 g#5:4 | a5:6 f#5:2 | e5:8 | f#5:2 a5:2 d6:4! | b5:4 e6:4! | c#6:3 b5 a5:4 | a5:4 b5:4',
      lines: { cnt: 'a4:4 e5:4 | e5:4 c#5:4 | d5:4 a4:4 | c#5:8 | d5:4 f#5:4 | g#4:4 b4:4 | a4:4 e5:4 | f#5:4 g#5:4' },
    },
    C: {
      ch: 'A | B/A | A | B/A | F#m7 | C#m7 | Dmaj7 | Esus4', scale: ['a', 'lydian'],
      mel: 'e6:8! | d#6:4 b5:4 | c#6:8 | b5:4 f#5:4 | a5:4 c#6:4 | b5:4 g#5:4 | f#5:4 a5:4 | b5:7 -:1',
      lines: { cnt: 'a4:4 c#5:4 | b4:4 f#5:4 | e5:4 a4:4 | d#5:8 | c#5:4 e5:4 | e5:8 | d5:4 c#5:4 | e5:4 a4:4' },
    },
    /** Run, and do not stop at the edge. */
    H: {
      ch: 'Dmaj7 | E | C#m7 | F#m7 | Bm7 | E7 | Aadd9 | E7sus', pu: 'a4 b4 g#4 a4', dyn: 1.05,
      mel: 'a5:4! f#5 a5 c#6:2 | b5:6 g#5:2 | g#5:3 b5 e6:4! | c#6:6 a5:2 | b5:2 c#6 d6 f#6:4! | e6:3 d6 b5:4 | c#6:6 b5:2 | a5:8',
      lines: { cnt: 'f#4:4 a4:4 | g#4:4 b4:4 | e5:4 g#4:4 | a4:4 e5:4 | d5:4 a4:4 | g#4:8 | e5:4 a4:4 | e4:8' },
    },
    H2: {
      ch: 'Dmaj7 | E | C#7/F | F#m7 | Bm7 | C#m7 | D E | A', pu: 'a4 b4 g#4 a4', dyn: 1.09,
      mel: 'a5:4! d6 c#6 a5:2 | b5:3 c#6 e6:4 | g#5:2 c#6:2 e#6:4! | f#6:6! e6:2 | d6:3 c#6 b5:2 f#5:2 | e6:4 g#5:2 b5:2 | a5 b5 d6:2 b5:2 g#5:2 | a5:8',
      lines: { cnt: 'f#4:4 d5:4 | g#4:4 b4:4 | c#5:4 g#4:4 | a4:4 c#5:4 | d5:4 b4:4 | g#4:4 e5:4 | f#4:4 g#4:4 | c#5:8' },
    },
    S: { ch: 'Dmaj7 | E/D | C#m7 | F#m7 | Bm7 | Dmaj7 | E7sus | E7sus', mel: 'c#6:8 | b5:8 | e6:4 b5:4 | a5:8 | d6:8 | f#5:4 a5:4 | b5:8 | -:8' },
    X: {
      ch: 'F#m | F#m | D | E | F#m | Bm | D | C#7', scale: ['f#', 'harmonic'],
      mel: 'f#5:2! g#5:2 e#5:2 f#5:2 | c#6:8! | d6:4 a5:4 | b5:4 g#5:4 | a5:4 c#6:4 | d6:4! b5:4 | a5:4 f#5:4 | g#5:4 e#5:4',
      lines: { cnt: 'c#5:8 | a4:4 f#5:4 | f#5:8 | e5:8 | c#5:8 | d5:4 f#5:4 | d5:8 | c#5:4 b4:4' },
    },
    X2: {
      ch: 'F#m | D | Bm | C#7 | F#m/A | Bm | G#m7b5 | C#7', scale: ['f#', 'harmonic'],
      mel: 'c#6 d6 b#5 c#6 f#6:4! | f#6:4 d6:4 | d6:3 c#6 b5:4 | c#6:4 g#5:4 | a5:2 c#6:2 f#5:4 | b5:4 d6:4! | b5:4 g#5:4 | e#5:8',
      lines: { cnt: 'a5:8 | a5:8 | f#5:8 | e#5:4 b4:4 | c#5:8 | f#5:4 b4:4 | d5:8 | b4:4 g#4:4' },
    },
  },
  form: {
    build: 'I:- A:whistle H:piano,flute=cnt I:- A2:harp B:celesta H2:whistle,viola=cnt I:- C:choir A:ocarina B:flute,viola=cnt H:flute,viola=cnt A2:mbox',
    wave: 'A:whistle,viola=cnt H:ens,whistle,viola=cnt H2:ens,flute,horn=cnt B:violin,viola=cnt A2:whistle,flute/h C:choir,celesta=cnt H:piano,aah,horn=cnt H2:ens,aah,horn=cnt A:nylon,flute=cnt B:whistle,choir=cnt A2:flute,violin/h H^2:ens,whistle,horn=cnt H2^2:ens,aah,violin/h,horn=cnt C:violin,harp=cnt A:ocarina,viola=cnt A2:horn,whistle',
    boss: 'X:horn,viola=cnt X2:violin,horn=cnt X:choir,horn,viola=cnt X2:whistle,violin,horn=cnt X^1:ens,horn,viola=cnt X2^1:ens,whistle/h,horn=cnt', draft: 'S:harp S:choir',
  },
};
