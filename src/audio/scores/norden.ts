/** The first four islands. Fiddle, pump organ, harp, wood: the North, as it was before it floated. */
import type { SceneScore } from './types';

/** Beacon Isle: a D mixolydian shanty over hardanger drones. The turn rocks like a rowing boat; the leap is the beam coming round. */
export const COVE: SceneScore = {
  id: 'cove', title: 'Fyrholmen', key: 'd', scale: 'mixolydian', bpm: 118, bar: 6, accents: [1, 0.5, 0.62, 0.85, 0.5, 0.66], room: 'outdoors', wet: 0.8, g: 0.89, tempo: { build: 0.9, wave: 1.02, boss: 1.12 }, safe: 'd e g a', sig: { inst: 'fiddle', orn: 0.4 },
  leads: {
    ens: { inst: 'ens', g: 0.67, pan: -0.05, send: 0.45, legato: 1 }, whistle: { inst: 'whistle', g: 0.42, pan: 0.3, send: 0.5, orn: 0.3 },
    fiddle: { inst: 'fiddle', oct: 0, g: 0.67, pan: -0.15, send: 0.4, orn: 0.45, legato: 0.98 }, low: { inst: 'fiddle', oct: -12, g: 0.59, pan: 0.2, send: 0.4 }, reed: { inst: 'reed', oct: -12, g: 0.59, pan: 0.25, send: 0.3 }, flute: { inst: 'flute', g: 0.65, pan: 0.15, send: 0.45, orn: 0.35 },
    crystal: { inst: 'crystal', g: 0.92, pan: 0.05, send: 0.4 }, harp: { inst: 'harp', g: 0.81, pan: -0.25, send: 0.4 }, horn: { inst: 'horn', oct: -12, g: 0.76, pan: 0.2, send: 0.45 }, dulc: { inst: 'dulcimer', oct: -12, g: 0.76, pan: -0.3, send: 0.35 },
  },
  parts: [
    { id: 'organ', role: 'drone', inst: 'reed', notes: 'd3 a3', every: 4, pan: 0.2, send: 0.35, when: { b: 0.24, w: 0.16, d: 0.26, out: 'H H2 C' } },
    { id: 'symp', role: 'drone', inst: 'fiddle', notes: 'd4 a4', every: 4, pan: -0.35, send: 0.5, when: { b: 0.08, w: 0.1, x: 0.12, turn: [2, 0], out: 'H H2 C B B2' } },
    { id: 'harp', role: 'arp', inst: 'harp', n: 4, lo: 50, hi: 74, pat: 'R 1 2 3 2 1 | 0 2 3 4 3 2', cell: 1, ring: 6, vel: 0.55, pan: -0.3, send: 0.4, when: { b: 0.58, w: 0.28, turn: [2, 0] } },
    { id: 'harp2', role: 'arp', inst: 'harp', n: 4, lo: 50, hi: 74, pat: 'R - 2 3 - 1 | 0 - 3 4 - -', cell: 1, ring: 8, vel: 0.5, pan: -0.3, send: 0.4, when: { b: 0.58, turn: [2, 1] } },
    { id: 'porch', role: 'arp', inst: 'steel', n: 4, lo: 50, hi: 69, pat: 'd - - d - u | d - u d - -', cell: 1, ring: 2.4, vel: 0.55, pan: 0.3, send: 0.25, when: { b: 0.34, in: 'H H2 B2' } },
    { id: 'strum', role: 'arp', inst: 'steel', n: 4, lo: 50, hi: 69, pat: 'D - u D - U | D - u D U u', cell: 1, ring: 1.4, vel: 0.55, pan: 0.32, send: 0.15, when: { w: 0.5 } },
    { id: 'bass', role: 'bass', inst: 'bass', lo: 33, pat: 'R _ _ 5 _ - | R _ _ 5 _ a', cell: 1, send: 0.1, when: { b: 0.36 } },
    { id: 'ebass', role: 'bass', inst: 'ebass', lo: 33, pat: 'R _ - 5 _ a | R _ 8 5 _ -', alts: ['R _ R 5 8 a', 'R _ u 3 _ 5', 'R - R 5 - a'], cell: 1, send: 0.06, when: { w: 0.78 } },
    { id: 'pad', role: 'pad', inst: 'strings', n: 3, lo: 52, hi: 71, send: 0.45, when: { b: 0.16, w: 0.2, x: 0.3, d: 0.35, night: 1.8 } },
    { id: 'deck', role: 'perc', hits: { bodhran_d: 'x..o..|x..o.o', bodhran_t: '..o.oo|.oo.oo' }, cell: 1, fill: { bodhran_d: 'x.xx.x', bodhran_t: '.x..x.' }, fills: [{ bodhran_d: 'x..xxx', bodhran_t: 'xoxoxo' }, { bodhran_d: 'xx.xx.' }], fillEvery: 4, pan: -0.08, send: 0.2, when: { w: 0.66, min: 0.1 } },
    { id: 'kit', role: 'perc', hits: { bd: 'X....o|X..o..', sn: '...X.,|...X,.', hat: 'x,ox,o' }, cell: 1, fill: { sn: '...X.x', tom_l: '....x.' }, fills: [{ sn: '...Xxx' }, { tom_h: '...xx.', tom_l: '.....x' }, { sn: 'x.xX.x', hat: '......' }], fillEvery: 8, late: 0.004, pan: 0.04, send: 0.14, when: { w: 0.74, min: 0.35 } },
    { id: 'spray', role: 'perc', hits: { tamb: 'o.xo.x', shaker: 'o,oo,o' }, cell: 1, pan: 0.38, send: 0.2, when: { w: 0.36, min: 0.3, in: 'H H2 B2' } },
    { id: 'breaker', role: 'perc', hits: {}, cell: 1, into: 'H', pan: -0.25, send: 0.3, when: { w: 0.60, min: 0.15 } },
    { id: 'haul', role: 'arp', inst: 'spic', n: 3, lo: 57, hi: 74, pat: '0 1 2 0 1 2 | 2 1 0 1 2 1', cell: 1, ring: 1, vel: 0.6, pan: -0.35, send: 0.25, when: { w: 0.42, min: 0.62 } },
    { id: 'buoy', role: 'arp', inst: 'crystal', n: 3, lo: 74, hi: 91, pat: '- - - 2 - - | - - - - - - | - 1 - - - - | - - - - - 0', cell: 1, ring: 6, vel: 0.4, pan: 0.5, send: 0.7, when: { b: 0.35, w: 0.2, d: 0.6, night: 1.6 } },
    { id: 'swell', role: 'bass', inst: 'bass', lo: 33, pat: 'R R u R l R | R 5 8 5 u l', cell: 1, send: 0.12, when: { x: 0.95 } },
    { id: 'swell2', role: 'bass', inst: 'bowbass', lo: 33, pat: 'R _ _ _ _ _', cell: 1, send: 0.3, when: { x: 0.45 } },
    { id: 'storm', role: 'perc', hits: { taiko: 'X..x.o|X.xx..', bodhran_t: 'oxoxox', boom: 'x.....|......' }, cell: 1, fill: { taiko: 'XxxXxx' }, fillEvery: 4, send: 0.3, when: { x: 0.75 } },
    { id: 'gale', role: 'arp', inst: 'dulcimer', n: 3, lo: 57, hi: 74, pat: '0 1 2 1 0 1 2 1 0 1 2 1', cell: 0.5, ring: 1, vel: 0.5, pan: 0.35, send: 0.25, when: { x: 0.4, w: 0.24, min: 0.88, out: 'H H2' } },
  ],
  sections: {
    I: { ch: 'D5 | C/D | D5 | Am7' },
    A: {
      ch: 'D5 | D5 | C | G | Am7 | D | C | D5',
      mel: 'd5:2! e5 c5:2 d5 | a5:3! g5:2 f#5 | e5:2 f#5 d5:2 e5 | b5:3! a5:2 g5 | c6:3! b5:2 a5 | a5:2 g5 f#5:2 d5 | e5:2 g5 e5:2 c5 | d5:5 a4',
      lines: { cnt: 'd4:6 | f#4:3 e4:3 | e4:3 c4:3 | d4:6 | e4:3 g4:3 | f#4:6 | g4:3 e4:3 | f#4:6' },
    },
    A2: {
      ch: 'D5 | D5 | C | G | D/F# | G | Am7 C | D5',
      mel: 'd5:2! e5 c5:2 d5 | a5:3! b5:2 a5 | g5:2 e5 d5:2 e5 | b5:3 d6:2! b5 | a5:2 f#5 d5:2 f#5 | g5:3 b5:2 g5 | a5:2 g5 e5:2 c5 | d5:6',
      lines: { cnt: 'd4:6 | f#4:6 | e4:3 g4:3 | g4:3 b4:3 | a4:6 | b4:3 d4:3 | c4:3 e4:3 | f#4:6' },
    },
    B: {
      ch: 'G | D/F# | Em7 | C | G/B | D/A | C G/B | Am7 D',
      mel: 'b5:3! d6:3 | a5:3 f#5:2 a5 | g5:3 b5:2 g5 | e5:5 d5 | g5:2 a5 b5:2 g5 | a5:2 b5 a5:2 f#5 | e5:2 c5 d5:2 b4 | c5:3 d5:3',
      lines: { cnt: 'd4:6 | d4:3 a4:3 | e4:6 | g4:6 | d4:6 | f#4:6 | g4:3 g4:3 | g4:3 f#4:3' },
    },
    B2: {
      ch: 'G | D/F# | Em7 | C | Bm | Em7 | Am7 D | D5',
      mel: 'b5:3! d6:3 | a5:3 d6:2 a5 | b5:3 g5:3 | e5:4 g5:2 | f#5:2 g5 f#5:2 d5 | e5:3 g5:3 | a5:3 f#5:2 e5 | d5:6',
      lines: { cnt: 'g4:6 | f#4:6 | d4:3 b4:3 | c4:4 e4:2 | d4:6 | b3:3 d4:3 | c4:3 d4:3 | f#4:6' },
    },
    C: {
      ch: 'Bm | G | Em7 | D | Bm | G | Em7 | A7sus',
      mel: 'd6:6 | b5:4 a5:2 | g5:6 | f#5:4 e5:2 | d6:4 e6:2 | d6:4 b5:2 | g5:3 b5:3 | a5:6',
      lines: { cnt: 'f#4:6 | g4:4 d4:2 | e4:6 | d4:4 a4:2 | b4:6 | g4:4 d4:2 | b3:6 | d4:3 e4:3' },
    },
    /** The beam comes round and there is the whole sea. */
    H: {
      ch: 'G | A | F#m7 | Bm | Em7 | C | G/B | A7sus:3 A7:3', scale: ['d', 'major'], pu: 'd5:.5 e5:.5 c#5 d5', dyn: 1.05,
      mel: 'd6:3! b5:2 d6 | c#6:3 a5:2 b5 | c#6:2 b5 a5:2 f#5 | b5:3 f#5:3 | g5:2 a5 b5:2 d6 | e6:3! c6:2 g5 | b5:2 a5 g5:2 b5 | a5:6',
      lines: { cnt: 'g4:6 | e4:3 a4:3 | a4:3 f#4:3 | d4:6 | b4:3 g4:3 | g4:3 e4:3 | d4:3 g4:3 | e4:6' },
    },
    H2: {
      ch: 'G | A | F#m7 | Bm | Em7 | C | G:3 A:3 | D', scale: ['d', 'major'], pu: 'd5:.5 e5:.5 c#5 d5', dyn: 1.08,
      mel: 'd6:3! b5:2 d6 | e6:3! c#6:2 a5 | f#6:3! e6:2 c#6 | d6:3 b5:3 | g5:2 a5 b5:2 d6 | c6:3 g5:2 a5 | b5:2 d6 c#6:2 e6 | d6:6',
      lines: { cnt: 'b4:6 | a4:3 c#5:3 | a4:3 c#5:3 | f#4:6 | g4:3 d4:3 | e4:6 | g4:3 a4:3 | f#4:6' },
    },
    S: { ch: 'D5 | C/D | Bm | G | Em7 | C | A7sus | A7sus', mel: 'a5:6 | g5:3 e5:3 | f#5:6 | b5:3 d6:3 | b5:6 | g5:4 e5:2 | d5:6 | e5:6' },
    X: {
      ch: 'Dm | C | Dm | Gm | Bb | C | Dm | A7', scale: ['d', 'aeolian'],
      mel: 'd5:4! e5:2 | c5:4 d5:2 | a5:6! | g5:3 f5:2 d5 | f5:4 g5:2 | e5:4 g5:2 | f5:2 e5 d5:3 | c#5:3 e5:3',
      lines: { cnt: 'a4:6 | e4:4 g4:2 | f4:6 | bb4:6 | d4:6 | c4:4 e4:2 | a4:6 | g4:3 a4:3' },
    },
    X2: {
      ch: 'Dm | Bb | F | C | Gm | Dm | Bb | A7sus A7', scale: ['d', 'aeolian'],
      mel: 'd6:3! c6:2 a5 | bb5:4 f5:2 | a5:3 c6:2 a5 | g5:6 | bb5:3! a5:2 g5 | a5:4 d5:2 | f5:2 g5 a5:2 bb5 | a5:3 c#6:3',
      lines: { cnt: 'f4:6 | d4:6 | c4:6 | e4:4 c4:2 | d4:6 | f4:6 | bb4:3 d4:3 | d4:3 e4:3' },
    },
  },
  form: {
    build: 'I:- A:harp H:flute,harp=cnt I:- A2:fiddle B:reed B2:flute,fiddle/h H2:crystal,low=cnt C:low,harp=cnt I:- A:crystal A2:harp,flute/h H:reed,harp=cnt B:dulc',
    wave: 'A:fiddle H:fiddle,flute,low=cnt H2:fiddle,whistle,reed=cnt B:flute,reed=cnt A2:reed,fiddle/h C:horn,harp=cnt H:whistle,ens,horn=cnt H2:ens,fiddle,horn=cnt A:flute,low=cnt B2:fiddle,low=cnt A2:dulc,fiddle/h H^2:fiddle,ens,horn=cnt H2^2:ens,flute,fiddle/h,horn=cnt C:fiddle,low=cnt',
    boss: 'X:horn,low=cnt X2:fiddle,horn=cnt X:fiddle,horn,reed=cnt X2:fiddle,flute/h,horn=cnt X^1:horn,low=cnt X2^1:ens,fiddle/h,horn=cnt', draft: 'S:crystal S:harp',
  },
};

/** Windmill Hill: a ländler in F with flour on its shoes. The water wheel keeps time in wood. */
export const MILL: SceneScore = {
  id: 'mill', title: 'Kornmølla', key: 'f', scale: 'major', bpm: 140, bar: 6, accents: [1, 0.5, 0.7, 0.55, 0.74, 0.58], room: 'outdoors', wet: 0.7, g: 1.05, tempo: { build: 0.88, wave: 1, boss: 1.12 }, safe: 'f g a c d', sig: { inst: 'clar', orn: 0.3 },
  leads: {
    clar: { inst: 'clar', g: 0.66, pan: -0.05, send: 0.35, orn: 0.3, late: 0.006 }, chal: { inst: 'clar', oct: -12, g: 0.66, pan: 0.2, send: 0.35 }, ens: { inst: 'ens', g: 0.59, pan: -0.15, send: 0.4, legato: 1 },
    flute: { inst: 'flute', g: 0.62, pan: 0.15, send: 0.4, orn: 0.4 }, pizz: { inst: 'pizz', g: 0.8, pan: -0.15, send: 0.35 }, celesta: { inst: 'celesta', g: 0.75, pan: 0.25, send: 0.35 }, violin: { inst: 'violin', g: 0.52, pan: -0.25, send: 0.4 }, viola: { inst: 'violin', oct: -12, g: 0.52, pan: -0.1, send: 0.4 }, dulc: { inst: 'dulcimer', oct: -12, g: 0.75, pan: -0.3, send: 0.3, orn: 0.2 },
    ocarina: { inst: 'ocarina', g: 0.55, pan: 0.1, send: 0.4, orn: 0.3 }, marimba: { inst: 'marimba', oct: -12, g: 0.8, pan: 0.2, send: 0.3 }, cello: { inst: 'violin', g: 0.4, pan: 0.3, send: 0.4 }, horn: { inst: 'horn', oct: -12, g: 0.62, pan: 0.2, send: 0.4 },
  },
  parts: [
    { id: 'chords', role: 'arp', inst: 'pizz', n: 3, lo: 57, hi: 74, pat: '- - 0+1+2 - 0+1+2 - | - - 0+1+2 - 0+1+2 3', cell: 1, ring: 1, vel: 0.5, pan: -0.3, send: 0.25, when: { b: 0.42, w: 0.58 } },
    { id: 'bass', role: 'bass', inst: 'bass', lo: 33, pat: 'R _ - - - - | 5 _ - - a -', alts: ['R _ - 5 a -', 'R _ 3 _ 5 _'], cell: 1, send: 0.08, when: { b: 0.5, w: 0.88 } },
    { id: 'harp', role: 'arp', inst: 'harp', n: 4, lo: 53, hi: 77, pat: '0 1 2 3 4 3', cell: 1, ring: 4, vel: 0.45, pan: 0.35, send: 0.35, when: { b: 0.45, w: 0.28, turn: [2, 1] } },
    { id: 'pad', role: 'pad', inst: 'strings', n: 3, lo: 53, hi: 72, send: 0.4, when: { b: 0.12, w: 0.24, d: 0.35, night: 1.8 } },
    { id: 'barn', role: 'arp', inst: 'steel', n: 4, lo: 52, hi: 70, pat: '- - D - D u | - - D - U -', cell: 1, ring: 1.1, vel: 0.5, pan: 0.34, send: 0.15, when: { w: 0.42, min: 0.2, in: 'H H2 B2' } },
    { id: 'wheel', role: 'perc', hits: { wood_lo: 'x.....|...o..', wood_hi: '..o.o.|..o.xo' }, cell: 1, pan: 0.4, send: 0.2, when: { b: 0.26, w: 0.38 } },
    { id: 'grain', role: 'perc', hits: { shaker: 'o,o,o,', brush: '..x.x.' }, cell: 1, fill: { brush: '..xxxx' }, fillEvery: 8, pan: -0.32, send: 0.15, when: { w: 0.42, min: 0.12 } },
    { id: 'stamp', role: 'perc', hits: { bd: 'X.....|X..o..', rim: '..o.o,|..o.oo', tamb: '..o.o.|..o.xx' }, cell: 1, fill: { bd: 'X...x.', tamb: 'xoxoxx' }, fills: [{ sn: '..xoxx' }, { rim: 'x.xx.x' }], fillEvery: 4, pan: 0.1, send: 0.15, when: { w: 0.68, min: 0.35 } },
    { id: 'boots', role: 'perc', hits: { clap: '..x.x.|..x.xo' }, cell: 1, pan: -0.15, send: 0.25, when: { w: 0.36, min: 0.45, in: 'H H2' } },
    { id: 'gust2', role: 'perc', hits: {}, cell: 1, into: 'H', pan: 0.25, send: 0.3, when: { w: 0.51, min: 0.15 } },
    { id: 'motor', role: 'arp', inst: 'harp', n: 3, lo: 57, hi: 74, pat: '0 2 1 2 0 2 1 2 0 2 1 2', cell: 0.5, ring: 1, vel: 0.5, pan: 0.3, send: 0.2, when: { w: 0.36, min: 0.7, x: 0.45 } },
    { id: 'skip', role: 'arp', inst: 'spic', n: 3, lo: 60, hi: 77, pat: '0 - 1 2 1 2 | 0 1 2 - 1 2', cell: 1, ring: 1, vel: 0.55, pan: -0.3, send: 0.25, when: { w: 0.4, min: 0.55, in: 'H H2 C' } },
    { id: 'glint', role: 'arp', inst: 'glock', n: 3, lo: 77, hi: 94, pat: '- - - - 2 - | - - - - - - | - - 0 - 1 - | - - - - - -', cell: 1, ring: 6, vel: 0.35, pan: 0.45, send: 0.55, when: { b: 0.4, w: 0.25, d: 0.5, night: 1.4 } },
    { id: 'sails', role: 'bass', inst: 'bass', lo: 31, pat: 'R 8 u 8 l 8 | R 8 5 8 u l', cell: 1, stac: true, send: 0.1, when: { x: 0.95 } },
    { id: 'gust', role: 'perc', hits: { taiko: 'X..x..|X..xx.', wood_hi: 'o.oxo.|ooxoxo', boom: 'x.....|......|......|......' }, cell: 1, fill: { taiko: 'X.xXxx' }, fillEvery: 4, send: 0.3, when: { x: 0.7 } },
    { id: 'low', role: 'pad', inst: 'strings', n: 3, lo: 45, hi: 62, send: 0.35, when: { x: 0.4 } },
  ],
  sections: {
    I: { ch: 'F | Bb/F | F | C7/G' },
    A: {
      ch: 'F | F/A | Bb | C7 | F | Dm | Gm7 | C7', pu: 'f5 g5 e5 f5',
      mel: 'c6:3! a5 f5:2 | c6:2 bb5 a5 g5 f5 | d6:3! bb5 g5:2 | e5:2 g5 a5 f5 g5 | c6:3! a5 f5:2 | d6:2 c6 a5 f5:2 | g5:2 bb5:2 d6:2 | c6:6',
      lines: { cnt: 'a4:4 c5:2 | c5:6 | d5:4 bb4:2 | bb4:4 c5:2 | a4:4 c5:2 | f4:4 a4:2 | bb4:4 g4:2 | e4:4 g4:2' },
    },
    A2: {
      ch: 'F | F/A | Bb | C7 | F/A | Bb:4 Bdim:2 | F/C:2 C7:4 | F', pu: 'f5 g5 e5 f5',
      mel: 'c6:3! a5 f5:2 | c6:2 bb5 a5 g5 f5 | d6:3! bb5 g5:2 | e5:2 g5 a5 f5 g5 | a5:2 c6:2 f6:2! | d6:2 bb5:2 d6:2 | c6:2 bb5 g5 e5:2 | f5:6',
      lines: { cnt: 'a4:4 c5:2 | c5:6 | d5:4 bb4:2 | bb4:4 c5:2 | c5:4 a4:2 | bb4:4 b4:2 | a4:2 bb4:4 | a4:6' },
    },
    B: {
      ch: 'Bb | Bb | F/A | F/A | Gm7 | C7 | F | F7',
      mel: 'd6:4! bb5:2 | f5:2 g5:2 bb5:2 | a5:4 f5:2 | c5:2 f5:2 a5:2 | g5:4 bb5:2 | g5 a5 f5 g5 e5:2 | f5:4 c5:2 | f5:2 g5:2 a5:2',
      lines: { cnt: 'f4:4 bb4:2 | d4:6 | f4:4 c4:2 | a4:6 | d4:4 g4:2 | e4:4 bb4:2 | a4:6 | eb4:4 c4:2' },
    },
    B2: {
      ch: 'Bb | C7/Bb | Am7 | Dm | Gm7 | C7 | F:2 Bb/F:4 | F',
      mel: 'd6:4! f6:2 | e6:2 d6 c6 bb5:2 | c6:4 a5:2 | f5:2 a5:2 d6:2 | bb5:3 a5 g5:2 | e5:2 g5:2 c6:2 | a5:2 d6:2 bb5:2 | a5:6',
      lines: { cnt: 'bb4:4 d5:2 | g4:4 e4:2 | e4:4 g4:2 | a4:4 f4:2 | d4:4 bb4:2 | bb4:4 g4:2 | f4:2 f4:4 | c4:6' },
    },
    C: {
      ch: 'Dm | Gm/D | A7/C# | Dm | Bb | F/A | Gm6 | A7', scale: ['d', 'harmonic'],
      mel: 'f5:2 e5 f5 a5:2 | g5:2 f5 g5 bb5:2 | a5:2 g5 a5 c#6:2 | d6:6! | d6:3 c6 bb5:2 | c6:3 bb5 a5:2 | g5:2 bb5:2 e5:2 | a5:6',
      lines: { cnt: 'd4:6 | d4:4 bb3:2 | e4:4 g4:2 | f4:4 a4:2 | f4:4 d4:2 | f4:6 | d4:4 e4:2 | c#4:4 e4:2' },
    },
    /** Flour in the sunbeam: the dance goes up on its toes. */
    H: {
      ch: 'Bb | C/Bb | Am7 | Dm | Gm7 | C7 | F | C7', pu: 'f5 g5 e5 f5', dyn: 1.05,
      mel: 'f6:3! d6 bb5:2 | e6:3 c6 g5:2 | c6:2 e6:2 d6 c6 | d6:4 a5:2 | bb5:2 d6:2 c6 bb5 | c6:2 bb5 g5 e5:2 | a5:4 c6:2 | g5:6',
      lines: { cnt: 'bb4:4 f4:2 | g4:6 | e4:4 g4:2 | f4:4 a4:2 | g4:4 d4:2 | bb4:4 g4:2 | f4:4 a4:2 | e4:6' },
    },
    H2: {
      ch: 'Bb | C/Bb | A7/C# | Dm | Gm7 | C7 | F:2 C7:4 | F', pu: 'f5 g5 e5 f5', dyn: 1.08,
      mel: 'f6:3! d6 bb5:2 | e6:3 d6 c6:2 | c#6:3 d6 e6:2 | f6:4! d6:2 | bb5 c6 d6 bb5 g5:2 | e6:3 d6 c6 bb5 | a5:2 bb5:2 e5:2 | f5:6',
      lines: { cnt: 'bb4:4 f4:2 | g4:6 | e4:4 g4:2 | a4:4 f4:2 | d4:4 bb4:2 | g4:4 e4:2 | c5:2 g4:4 | a4:6' },
    },
    S: { ch: 'Bbmaj7 | C/Bb | Am7 | Dm | Gm7 | F/A | C7sus | C7sus', mel: 'd6:6 | c6:4 g5:2 | c6:6 | a5:6 | bb5:6 | c6:4 a5:2 | f5:6 | g5:6' },
    X: {
      ch: 'Dm | Dm | Gm | Dm | Bb | C | Gm | A7', scale: ['d', 'harmonic'],
      mel: 'd5:2! e5:2 c#5:2 | d5:2 a5:4! | bb5:4 g5:2 | a5:4 f5:2 | d5:2 f5:2 bb5:2 | c6:4! g5:2 | bb5:2 a5:2 g5:2 | a5:4 c#5:2',
      lines: { cnt: 'a4:6 | f4:4 d4:2 | d4:6 | f4:6 | f4:4 d4:2 | e4:6 | d4:4 g4:2 | e4:4 g4:2' },
    },
    X2: {
      ch: 'Dm | Gm/D | Bb | A7 | Dm | F/A | Gm6 | A7', scale: ['d', 'harmonic'],
      mel: 'f5:2 a5:2 d6:2! | d6:4 bb5:2 | f5:2 bb5:2 d6:2 | c#6:4 e5:2 | f5 g5 e5 f5 d6:2! | c6:4 a5:2 | bb5 a5 g5:2 e5:2 | a5:6',
      lines: { cnt: 'd4:6 | g4:6 | d4:4 f4:2 | e4:4 g4:2 | a4:6 | f4:6 | d4:4 bb4:2 | g4:4 c#4:2' },
    },
  },
  form: {
    build: 'I:- A:pizz H:clar,celesta=cnt I:- A2:flute B:ocarina B2:celesta,clar/h H2:flute,chal=cnt I:- C:viola A:dulc H:ocarina,chal=cnt B:marimba A2:celesta,flute/h B2:clar',
    wave: 'A:flute H:flute,clar/h,cello=cnt H2:ens,flute,cello=cnt B:clar,cello=cnt B2:violin,flute/h A2:dulc,flute C:violin,cello=cnt H:clar,ens,horn=cnt H2:flute,ens,horn=cnt A:marimba,pizz/h A2:ocarina,clar/h C:flute,violin/h,chal=cnt H^2:ens,flute,horn=cnt H2^2:ens,flute,clar/h,horn=cnt B:horn,flute=cnt',
    boss: 'X:horn,cello=cnt X2:violin,dulc/h X:violin,horn,cello=cnt C:dulc,violin/h X2:flute,violin/h,horn=cnt X^1:ens,horn,cello=cnt X2^1:violin,dulc/h,horn=cnt', draft: 'S:celesta S:ocarina',
  },
};

/** The Stave Wood: E dorian, long breaths, parallel fifths on purpose, and a bell from the next valley. */
export const STAVE: SceneScore = {
  id: 'stave', title: 'Stavskogen', key: 'e', scale: 'dorian', bpm: 76, bar: 8, accents: [1, 0.5, 0.68, 0.5, 0.86, 0.5, 0.68, 0.55], room: 'hall', wet: 1, g: 0.673, tempo: { build: 0.92, wave: 1.08, boss: 1.3 }, safe: 'e f# a b d', sig: { inst: 'fiddle', orn: 0.5 },
  leads: {
    ens: { inst: 'ens', g: 0.94, pan: -0.1, send: 0.5, legato: 1 }, piano: { inst: 'piano', g: 0.95, pan: 0.12, send: 0.4 }, aah: { inst: 'aah', g: 0.65, send: 0.6, legato: 1 },
    violin: { inst: 'violin', g: 0.84, pan: -0.15, send: 0.5, legato: 1 }, viola: { inst: 'violin', oct: -12, g: 0.87, pan: 0.15, send: 0.5 }, glass: { inst: 'glass', g: 0.84, pan: 0.15, send: 0.6 }, felt: { inst: 'felt', oct: -12, g: 1.19, pan: 0.1, send: 0.35 }, choir: { inst: 'choir', g: 0.63, send: 0.6 },
    flute: { inst: 'flute', g: 0.81, pan: 0.2, send: 0.5, orn: 0.35 }, fiddle: { inst: 'fiddle', g: 0.77, pan: -0.25, send: 0.45, orn: 0.5 }, horn: { inst: 'horn', oct: -12, g: 1.01, pan: 0.2, send: 0.5 }, harp: { inst: 'harp', g: 1.05, pan: -0.3, send: 0.45 }, crystal: { inst: 'crystal', g: 1.12, pan: 0.05, send: 0.5 },
  },
  parts: [
    { id: 'drone', role: 'drone', inst: 'strings', notes: 'e3 b3', every: 4, pan: -0.1, send: 0.5, when: { b: 0.3, w: 0.26, d: 0.3, out: 'H H2 B' } },
    { id: 'pedal', role: 'drone', inst: 'bowbass', notes: 'e2', every: 4, send: 0.3, when: { b: 0.3, w: 0.2, night: 1.3, out: 'H H2 B' } },
    { id: 'bell', role: 'arp', inst: 'bell', n: 1, lo: 52, hi: 59, pat: '- - - - | - - - - | - - - - | - - - - | - - - - | - - - - | - - - - | 0 - - -', cell: 2, ring: 16, vel: 0.5, pan: 0.45, send: 0.9, when: { b: 0.5, w: 0.4, x: 0.6, night: 1.3 } },
    { id: 'harp', role: 'arp', inst: 'harp', n: 4, lo: 52, hi: 76, pat: 'R 1 2 3 4 3 2 1 | 0 2 3 4 5 4 3 2', cell: 1, ring: 8, vel: 0.45, pan: -0.35, send: 0.45, when: { b: 0.5, w: 0.5, turn: [3, 1, 2], out: 'H H2' } },
    { id: 'keys', role: 'arp', inst: 'piano', n: 4, lo: 52, hi: 74, pat: 'R 1 2 3 4 3 2 1 | R 2 3 4 3 2 3 1', cell: 1, ring: 5, vel: 0.46, pan: 0.14, send: 0.4, when: { b: 0.5, w: 0.62, in: 'H H2 B' } },
    { id: 'felt', role: 'arp', inst: 'felt', n: 3, lo: 52, hi: 71, pat: 'R - 0+1+2 - R - 0+1+2 - ', cell: 1, ring: 2.5, vel: 0.42, pan: 0.1, send: 0.35, when: { w: 0.5, b: 0.4, turn: [3, 0], out: 'H H2 B' } },
    { id: 'bass', role: 'bass', inst: 'bass', lo: 28, pat: 'R _ _ _ 5 _ _ a | R _ _ R 5 _ _ _', alts: ['R _ _ 5 8 _ a _'], cell: 1, send: 0.1, when: { w: 0.8 } },
    { id: 'floor', role: 'bass', inst: 'bowbass', lo: 28, pat: 'R _ _ _ _ _ _ _', cell: 1, send: 0.3, when: { b: 0.26, w: 0.3, in: 'H H2 B' } },
    { id: 'choir', role: 'pad', inst: 'choir', n: 3, lo: 52, hi: 71, send: 0.6, when: { b: 0.22, w: 0.36, x: 0.45, d: 0.35, night: 1.5 } },
    { id: 'nave', role: 'pad', inst: 'ens', n: 3, lo: 62, hi: 80, pan: 0.15, send: 0.55, when: { w: 0.26, min: 0.35, in: 'H H2' } },
    { id: 'staff', role: 'perc', hits: { bodhran_d: 'x.....o.|x...o...', bodhran_t: '..o.o..o|..o..oo.' }, cell: 1, fill: { bodhran_d: 'x..x.xx.' }, fillEvery: 4, send: 0.35, when: { w: 0.7, min: 0.15 } },
    { id: 'march', role: 'perc', hits: { tom_l: 'X.....x.|X..x....', sn: '....x..,|....x.,o', bd: 'x.......' }, cell: 1, fill: { tom_l: 'X..x.xxx', sn: '....x.xx' }, fills: [{ tom_h: '....xx..', tom_l: 'X.....xx' }], fillEvery: 4, send: 0.35, when: { w: 0.74, min: 0.42 } },
    { id: 'dawn', role: 'perc', hits: {}, cell: 1, into: 'H', pan: 0.2, send: 0.45, when: { w: 0.63, min: 0.15 } },
    { id: 'pine', role: 'perc', hits: { seeds: 'o.oo.oo.', wood_lo: '....x...|....x..o' }, cell: 1, pan: 0.35, send: 0.3, when: { w: 0.36, min: 0.3 } },
    { id: 'steps', role: 'arp', inst: 'spic', n: 3, lo: 52, hi: 69, pat: '0 0 1 0 2 0 1 0 | 0 0 1 0 2 1 0 1', cell: 1, ring: 1, vel: 0.62, pan: -0.3, send: 0.3, when: { w: 0.56, min: 0.55 } },
    { id: 'frost', role: 'arp', inst: 'celesta', n: 3, lo: 76, hi: 93, pat: '- - - 2 | - - - - | - 1 - - | - - - -', cell: 2, ring: 8, vel: 0.35, pan: 0.5, send: 0.8, when: { b: 0.36, w: 0.25, d: 0.5, night: 1.5 } },
    { id: 'ost', role: 'bass', inst: 'bass', lo: 28, pat: 'R R 8 R u R l R | R R 8 R 5 R u l', cell: 1, send: 0.12, when: { x: 0.95 } },
    { id: 'ost2', role: 'bass', inst: 'fiddle', lo: 52, pat: 'R _ _ _ u _ l _ ', cell: 1, pan: -0.4, send: 0.4, when: { x: 0.2 } },
    { id: 'timber', role: 'perc', hits: { taiko: 'X..x..x.|X..x.xx.', bodhran_t: '.o.o.o.o', boom: 'x.......|........' }, cell: 1, fill: { taiko: 'X.xxX.xx' }, fillEvery: 4, send: 0.4, when: { x: 0.75 } },
  ],
  sections: {
    I: { ch: 'E5 | D/E | E5 | A/E' },
    A: {
      ch: 'Em | D | Em | A | G | D | Bm | E5',
      mel: 'e5:2 f#5 d5 e5:2 b5:2! | a5:6 f#5:2 | g5:2 a5 f#5 g5:2 e5:2 | c#5:4 e5:4 | g5:3 a5 b5:4! | a5:3 g5 f#5:4 | d5:2 e5 c#5 d5:2 f#5:2 | e5:8',
      lines: { cnt: 'b4:4 g4:4 | f#4:6 a4:2 | b4:4 g4:4 | a4:4 c#5:4 | d5:4 b4:4 | f#4:4 a4:4 | f#4:4 b4:4 | b4:8' },
    },
    A2: {
      ch: 'Em | D | A/C# | G | Em | D | Bm | E5',
      mel: 'e5:2 f#5 d5 e5:2 b5:2! | d6:4! a5:4 | c#6:2 b5 a5 e5:4 | g5:2 a5 b5:2 d6:3 | b5:6 g5:2 | a5:3 g5 f#5:2 d5:2 | d5:2 e5 c#5 d5:2 f#5:2 | e5:8',
      lines: { cnt: 'g4:4 b4:4 | a4:4 f#4:4 | e4:4 a4:4 | b4:8 | g4:4 b4:4 | f#4:4 a4:4 | b4:4 d5:4 | b4:8' },
    },
    B: {
      ch: 'G | D/F# | A/E | Bm | G | D | A | Bm',
      mel: 'b5:6! d6:2 | a5:6 f#5:2 | e5:3 f#5 a5:4 | f#5:4 d5:4 | b5:4 g5:2 b5:2 | d6:4! a5:4 | c#6:3 b5 a5:2 c#6:2 | b5:8',
      lines: { cnt: 'd5:4 b4:4 | d5:4 a4:4 | c#5:4 e5:4 | d5:4 b4:4 | d5:4 b4:4 | a4:4 f#4:4 | e4:4 a4:4 | d5:8' },
    },
    B2: {
      ch: 'Em | A | D | G | Em | A | Bm | E5',
      mel: 'g5:3 a5 b5:4 | c#6:4! a5:4 | d6:4 f#5:4 | b5:4 g5:4 | g5:2 a5 f#5 g5:4 | e5:4 c#5:4 | d5:2 e5 c#5 d5:2 b4:2 | e5:8',
      lines: { cnt: 'b4:4 g4:4 | e4:4 c#5:4 | a4:4 d5:4 | d5:4 b4:4 | b4:4 e4:4 | a4:8 | f#4:4 b4:4 | b4:8' },
    },
    C: { ch: 'E5 | E5 | D/E | D/E | A/E | A/E | E5 | E5', mel: 'b5:8 | g5:4 e5:4 | a5:8 | f#5:4 d5:4 | e5:8 | a5:4 c#6:4 | b5:8 | -:8', lines: { cnt: '-:4 e4:4 | b4:8 | -:4 f#4:4 | a4:8 | -:4 e4:4 | c#5:8 | -:4 g4:4 | e4:8' } },
    /** The door of the church swings open and the valley sings back. */
    H: {
      ch: 'C | D | Bm7 | Em | Am7 | G/B | C D | Em D', scale: ['e', 'aeolian'], pu: 'e5 f#5 d5 e5', dyn: 1.06,
      mel: 'e6:4! d6:2 b5:2 | d6:4 a5:4 | d6:3 c6 b5:4 | b5:6 g5:2 | c6:3 b5 a5:2 g5:2 | b5:4 d6:4 | g5:2 c6:2 a5:2 d6:2 | b5:8',
      lines: { cnt: 'g4:8 | f#4:4 a4:4 | f#4:8 | g4:4 b4:4 | e4:4 g4:4 | d4:4 g4:4 | e4:4 f#4:4 | g4:4 a4:4' },
    },
    H2: {
      ch: 'C | D | B7/D# | Em | Am7 | G/B | Am7 D | E5', scale: ['e', 'aeolian'], pu: 'e5 f#5 d5 e5', dyn: 1.1,
      mel: 'e6:4! d6:2 b5:2 | f#6:4 e6:2 d6:2 | d#6:3 e6 f#6:4! | e6:6 b5:2 | c6:2 d6 e6 c6:2 a5:2 | b5:3 a5 g5:4 | c6:2 a5:2 f#5:4 | e5:8',
      lines: { cnt: 'e4:4 g4:4 | a4:8 | f#4:4 a4:4 | g4:4 b4:4 | c5:4 e4:4 | d4:8 | e4:4 a4:4 | b4:8' },
    },
    S: { ch: 'Em | D/E | A/E | Em | G | D | Asus4 | Asus4', mel: 'b5:8 | a5:4 f#5:4 | c#6:8 | b5:8 | d6:4 b5:4 | a5:8 | e5:8 | d5:8' },
    X: {
      ch: 'Em | Em | C | D | Em | G | Am | B7', scale: ['e', 'harmonic'],
      mel: 'e5:4! f#5:4 | d#5:4 e5:4 | g5:6 e5:2 | f#5:4 a5:4 | b5:8! | b5:4 d6:4 | c6:4 a5:4 | b5:4 d#5:4',
      lines: { cnt: 'b4:8 | g4:8 | e4:4 g4:4 | a4:4 f#4:4 | g4:8 | g4:4 b4:4 | e4:4 c5:4 | f#4:4 a4:4' },
    },
    X2: {
      ch: 'Em | C | Am | B7 | Em | F#m7b5 | G | B7', scale: ['e', 'harmonic'],
      mel: 'e5:1 f#5 d#5 e5 b5:4! | c6:4 g5:4 | a5:1 b5 g5 a5 e6:4! | d#6:4 b5:4 | g5:4 b5:4 | a5:4 c6:4 | b5:4 d6:4 | d#6:4 f#5:4',
      lines: { cnt: 'g4:8 | e4:8 | c5:4 a4:4 | f#4:8 | b4:8 | c5:8 | d5:4 b4:4 | a4:4 b4:4' },
    },
  },
  form: {
    build: 'I:- A:viola H:glass,harp=cnt I:- B:flute A2:felt C:harp=cnt H2:viola,piano=cnt I:- A:flute B2:viola,glass=cnt C:crystal H:piano,viola=cnt A2:glass,harp=cnt',
    wave: 'A:violin H:ens,choir,viola=cnt H2:ens,violin,horn=cnt A2:fiddle,viola/h B:flute,viola=cnt B2:horn,choir,viola=cnt C:glass,horn=cnt H:fiddle,ens,horn=cnt H2:ens,flute,aah,horn=cnt A:horn,choir B:violin,glass,viola=cnt A2:piano,violin/h H^2:ens,violin,horn=cnt H2^2:ens,aah,violin/h,horn=cnt',
    boss: 'X:horn,viola=cnt X2:fiddle,horn=cnt X:choir,horn,violin X2:violin,fiddle/h,horn=cnt X^1:ens,horn,viola=cnt X2^1:ens,violin,horn=cnt', draft: 'S:glass S:harp',
  },
};

/** Aurora Fjord: E-flat lydian. Almost nothing happens, slowly and in colour. */
export const AURORA: SceneScore = {
  id: 'aurora', title: 'Nordlysfjorden', key: 'eb', scale: 'lydian', bpm: 64, bar: 8, accents: [1, 0.5, 0.66, 0.5, 0.8, 0.5, 0.66, 0.55], room: 'hall', wet: 1.15, g: 0.73, tempo: { build: 0.94, wave: 1.12, boss: 1.5 }, safe: 'f g bb c d', sig: { inst: 'celesta' },
  leads: {
    piano: { inst: 'piano', g: 0.85, pan: 0.05, send: 0.5 }, ens: { inst: 'ens', g: 0.75, pan: -0.15, send: 0.6, legato: 1 }, aah: { inst: 'aah', g: 0.55, pan: 0.1, send: 0.65, legato: 1 },
    celesta: { inst: 'celesta', g: 0.85, pan: 0.1, send: 0.55 }, glass: { inst: 'glass', g: 0.7, pan: -0.1, send: 0.65 }, violin: { inst: 'violin', g: 0.48, pan: -0.2, send: 0.6, legato: 1 }, crystal: { inst: 'crystal', g: 0.85, pan: 0.15, send: 0.5 }, harp: { inst: 'harp', g: 0.75, pan: -0.3, send: 0.5 }, viola: { inst: 'violin', oct: -12, g: 0.5, pan: 0.2, send: 0.55 },
    choir: { inst: 'choir', oct: 0, g: 0.42, send: 0.65 }, horn: { inst: 'horn', oct: -12, g: 0.62, pan: 0.15, send: 0.6 }, felt: { inst: 'felt', oct: -12, g: 0.85, pan: 0.1, send: 0.45 }, glock: { inst: 'glock', oct: 12, g: 0.45, pan: 0.35, send: 0.6 },
  },
  parts: [
    { id: 'ribbon', role: 'pad', inst: 'glass', n: 3, lo: 58, hi: 79, pan: 0.15, send: 0.65, when: { b: 0.36, w: 0.34, x: 0.2, d: 0.45, night: 1.25 } },
    { id: 'ice', role: 'pad', inst: 'strings', n: 3, lo: 51, hi: 70, pan: -0.1, send: 0.5, when: { b: 0.2, w: 0.3, x: 0.4 } },
    { id: 'deep', role: 'drone', inst: 'bowbass', notes: 'eb2', every: 4, send: 0.3, when: { b: 0.26, w: 0.24, d: 0.2, out: 'H H2 B' } },
    { id: 'deep2', role: 'bass', inst: 'bowbass', lo: 30, pat: 'R _ _ _ _ _ _ _', cell: 1, send: 0.3, when: { b: 0.26, w: 0.28, in: 'H H2 B' } },
    { id: 'shimmer', role: 'arp', inst: 'celesta', n: 4, lo: 65, hi: 89, pat: '- 0 - 2 - 3 - 1 | - 4 - 3 - - - -', cell: 1, ring: 8, vel: 0.35, pan: 0.4, send: 0.7, when: { b: 0.42, w: 0.36, turn: [2, 1] } },
    { id: 'harp', role: 'arp', inst: 'harp', n: 4, lo: 51, hi: 75, pat: 'R - 1 2 3 - 4 - | 0 1 2 3 4 5 6 -', cell: 1, ring: 10, vel: 0.45, pan: -0.35, send: 0.5, when: { b: 0.5, w: 0.5, d: 0.4, turn: [2, 0], out: 'H H2' } },
    { id: 'keys', role: 'arp', inst: 'piano', n: 4, lo: 53, hi: 77, pat: 'R 2 3 4 5 4 3 2 | R 2 3 4 5 6 4 3', cell: 1, ring: 6, vel: 0.4, pan: 0.1, send: 0.5, when: { b: 0.55, w: 0.62, in: 'H H2' } },
    { id: 'bass', role: 'bass', inst: 'ebass', lo: 31, pat: 'R _ _ _ _ R 5 _ | R _ _ _ _ _ 8 a', alts: ['R _ _ 5 _ _ 8 _'], cell: 1, send: 0.1, when: { w: 0.62 } },
    { id: 'pulse', role: 'arp', inst: 'celesta', n: 4, lo: 63, hi: 87, pat: '0 1 2 3 2 1 2 3 0 1 2 3 2 1 2 3', cell: 0.5, ring: 3, vel: 0.35, pan: 0.3, send: 0.45, when: { w: 0.36, min: 0.6 } },
    { id: 'snow', role: 'perc', hits: { seeds: 'o,o,o,o,', brush: '..o...o.|..o...o,' }, cell: 1, pan: -0.25, send: 0.35, when: { w: 0.36, min: 0.12 } },
    { id: 'heart', role: 'perc', hits: { bd: 'X....o..|X..o....', rim: '....x...|....x..o' }, cell: 1, fill: { rim: '....x.xo' }, fillEvery: 8, send: 0.3, when: { w: 0.76, min: 0.3 } },
    { id: 'halo', role: 'perc', hits: { hat: 'o,x,o,xo', sn: '....x...|....x..,' }, cell: 1, fill: { sn: '....x.xx', tom_l: '...x....' }, fills: [{ tom_h: '....x.x.', tom_l: '.....x.x' }], fillEvery: 8, send: 0.4, when: { w: 0.62, min: 0.5 } },
    { id: 'crack', role: 'perc', hits: { wood_hi: '...o..o.|.o....o.', triangle: 'o.......|........' }, cell: 1, pan: 0.45, send: 0.5, when: { w: 0.3, min: 0.4 } },
    { id: 'curtain', role: 'perc', hits: {}, cell: 1, into: 'H', pan: 0.1, send: 0.55, when: { w: 0.60, min: 0.1 } },
    { id: 'chase', role: 'arp', inst: 'spic', n: 3, lo: 58, hi: 75, pat: '0 0 1 0 2 0 1 0 | 0 0 1 0 2 1 0 1', cell: 1, ring: 1, vel: 0.6, pan: -0.35, send: 0.4, when: { w: 0.5, min: 0.7 } },
    { id: 'star', role: 'arp', inst: 'glock', n: 3, lo: 79, hi: 98, pat: '- - 1 - | - - - - | - - - 2 | 0 - - -', cell: 2, ring: 8, vel: 0.35, pan: 0.55, send: 0.8, when: { b: 0.36, w: 0.28, d: 0.5, night: 1.4 } },
    { id: 'floe', role: 'bass', inst: 'bass', lo: 31, pat: 'R - u l R - 5 - | R - u l R 8 5 u', cell: 1, send: 0.15, when: { x: 0.95 } },
    { id: 'floe2', role: 'arp', inst: 'dulcimer', n: 3, lo: 58, hi: 75, pat: '0 1 2 1 0 1 2 1 0 1 2 1 0 1 2 1', cell: 0.5, ring: 1.5, vel: 0.5, pan: 0.3, send: 0.35, when: { x: 0.4 } },
    { id: 'calve', role: 'perc', hits: { taiko: 'X...x.x.|X.x...xx', boom: 'x.......|........', shaker: 'oooooooo' }, cell: 1, fill: { taiko: 'X.x.XxXx' }, fillEvery: 4, send: 0.45, when: { x: 0.75 } },
  ],
  sections: {
    I: { ch: 'Ebmaj7 | F/Eb | Ebmaj7 | F/Eb' },
    A: {
      ch: 'Ebmaj7 | F/Eb | Cm9 | Gm7 | Ebmaj7 | F/Eb | Dm7 | Gm7',
      mel: 'eb5 f5 d5 eb5 bb5:4! | a5:6 g5:2 | g5 a5 f5 g5 d6:4! | bb5:6 a5:2 | g5:4 bb5:4 | c6:3 a5 f5:4 | a5 bb5 g5 a5 f5:4 | g5:8',
      lines: { cnt: 'g4:8 | a4:4 c5:4 | eb5:4 bb4:4 | d5:4 f4:4 | d5:8 | c5:8 | f4:4 c5:4 | bb4:8' },
    },
    A2: {
      ch: 'Ebmaj7 | F/Eb | Bb/D | Cm9 | Ebmaj7 | F | Gm7 | Ebmaj7',
      mel: 'eb5 f5 d5 eb5 bb5:4! | c6:6 a5:2 | bb5 c6 a5 bb5 f6:4! | eb6:6 d6:2 | bb5:4 g5:4 | a5:4 c6:4 | bb5 c6 a5 bb5 g5:4 | bb5:8',
      lines: { cnt: 'g4:8 | f4:4 a4:4 | d5:4 bb4:4 | g4:8 | d5:4 bb4:4 | c5:4 f4:4 | d5:8 | g4:8' },
    },
    B: {
      ch: 'Cm9 | Cm9 | F | F | Gm7 | Dm7 | Ebmaj7 | F',
      mel: 'd6:8! | c6:4 g5:4 | a5:8 | f5:4 c6:4 | bb5:6 a5:2 | f5:4 a5:4 | g5:4 d6:4 | c6:8',
      lines: { cnt: 'bb4:8 | eb5:8 | c5:8 | a4:8 | d5:8 | c5:8 | bb4:8 | a4:4 f4:4' },
    },
    B2: {
      ch: 'Ebmaj7 | Dm7 | Cm9 | Bb/D | Ebmaj7 | F/Eb | Gm7 | Gm7',
      mel: 'g5:4 d6:4! | c6:6 a5:2 | bb5:4 g5:4 | f5:8 | g5 a5 f5 g5 d6:4! | c6:4 a5:4 | bb5:8 | g5:8',
      lines: { cnt: 'bb4:8 | f4:4 a4:4 | eb5:4 d5:4 | bb4:8 | g4:8 | c5:4 f4:4 | d5:8 | d5:8' },
    },
    /** The whole sky lets go at once. */
    H: {
      ch: 'Ebmaj7 | F/Eb | Dm7 | Gm7 | Ebmaj7 | F | Bb/D | F7sus', pu: 'eb5 f5 d5 eb5', dyn: 1.06,
      mel: 'eb6:4! d6:2 bb5:2 | c6:4 f5:2 a5:2 | a5:3 bb5 c6:2 d6:2 | d6:6 bb5:2 | g5:4 d6:4! | c6:3 bb5 a5:2 f5:2 | bb5:4 d6:4 | c6:8',
      lines: { cnt: 'g4:8 | a4:4 c5:4 | f4:4 a4:4 | bb4:4 d5:4 | bb4:4 g4:4 | a4:8 | f4:4 bb4:4 | bb4:4 c5:4' },
    },
    H2: {
      ch: 'Ebmaj7 | F/Eb | D7/F# | Gm7 | Ebmaj7 | F | Cm9 F | Ebmaj7', pu: 'eb5 f5 d5 eb5', dyn: 1.1,
      mel: 'eb6:4! d6:2 bb5:2 | f6:4! c6:4 | d6:3 c6 a5:4 | bb5:4 g5:2 d6:2 | eb6:3! d6 bb5:2 g5:2 | a5:4 c6:4 | g5:2 eb5:2 f5:2 a5:2 | bb5:8',
      lines: { cnt: 'g4:4 bb4:4 | a4:8 | f#4:4 a4:4 | d5:4 bb4:4 | g4:8 | f4:4 a4:4 | g4:4 c4:4 | g4:8' },
    },
    S: { ch: 'Ebmaj7 | F/Eb | Ebmaj7 | F/Eb | Cm9 | Dm7 | F7sus | F7sus', mel: 'bb5:4 d6:4 | c6:8 | g5:4 bb5:4 | a5:8 | g5:8 | f5:4 a5:4 | bb5:8 | -:8' },
    X: {
      ch: 'Cm | Cm | Ab | Gm | Cm | Eb | Fm | G7', scale: ['c', 'harmonic'],
      mel: 'c5:2! d5:2 b4:2 c5:2 | g5:8! | ab5:4 c6:4 | bb5:4 g5:4 | eb6:6! d6:2 | bb5:4 g5:4 | ab5:4 f5:4 | g5:4 b4:4',
      lines: { cnt: 'g4:8 | c5:4 eb5:4 | c5:4 eb5:4 | d5:8 | g4:8 | eb5:8 | c5:8 | d5:4 f4:4' },
    },
    X2: {
      ch: 'Cm | Ab | Fm | G7 | Cm/Eb | Fm | Dm7b5 | G7', scale: ['c', 'harmonic'],
      mel: 'g5 ab5 f#5 g5 c6:4! | eb6:4 c6:4 | c6:3 bb5 ab5:4 | b5:4 d6:4 | c6:2 g5:2 eb5:4 | ab5:4 c6:4 | f5:4 ab5:4 | g5:8',
      lines: { cnt: 'eb5:8 | c5:8 | ab4:4 c5:4 | d5:4 f5:4 | g4:8 | f4:4 ab4:4 | c5:4 d5:4 | b4:4 d5:4' },
    },
  },
  form: {
    build: 'I:- A:celesta H:piano,glass=cnt I:- B:glass A2:crystal H2:harp,viola=cnt I:- B2:harp A:felt,glass=cnt H:celesta,viola=cnt B:violin,celesta=cnt',
    wave: 'A:crystal,viola=cnt H:ens,celesta,viola=cnt H2:ens,violin,horn=cnt B:glass,harp=cnt A2:violin,viola=cnt B2:celesta,viola=cnt H:piano,aah,viola=cnt H2:ens,aah,horn=cnt A:choir,celesta A2:harp,glock B:violin,choir=cnt H^2:ens,violin,horn=cnt H2^2:ens,aah,violin/h,horn=cnt B2:horn,glass=cnt',
    boss: 'X:horn,viola=cnt X2:violin,horn=cnt X:choir,horn,viola=cnt X2:violin,choir/h,horn=cnt X^1:ens,horn,viola=cnt X2^1:ens,violin,horn=cnt', draft: 'S:celesta S:glass',
  },
};
