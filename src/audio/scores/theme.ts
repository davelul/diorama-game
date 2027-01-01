/**
 * The theme of the star. It circles (the turn: 1 2 7 1), then leaps for its place in the sky. Each time it gets a little higher:
 * a fifth, a sixth, a seventh, and at last the octave (H, the refrain). Every island's score is grown from that turn-and-leap.
 */
import type { SceneScore, Section } from './types';

export const THEME: Record<'I' | 'J' | 'A' | 'A2' | 'B' | 'B2' | 'C' | 'H' | 'H2', Section> = {
  I: { ch: 'Dm | Dm/C | Bbmaj7 | A7sus:4 A7:2' }, J: { ch: 'Dm | A7sus:3 A7:3' },
  A: {
    ch: 'Dm | Dm/F | Gm | C7 | F | Bbmaj7 | Em7b5 | A7', pu: 'd5 e5 c#5 d5',
    mel: 'a5:4! g5:2 | f5:2 d5 e5 c#5 d5 | bb5:4! a5:2 | g5:2 e5 f5 d5 e5 | c6:3! bb5 a5:2 | bb5:3 a5 f5:2 | g5:3 f5 e5:2 | e5:6',
    lines: { cnt: 'f4:4 e4:2 | d4:6 | d4:4 c4:2 | bb3:6 | a3:4 c4:2 | d4:6 | d4:4 e4:2 | c#4:6' },
  },
  A2: {
    ch: 'Dm | Bb | Gm | C7 | F | Gm | Dm/A:2 A7:4 | Dm', pu: 'd5 e5 c#5 d5',
    mel: 'a5:4! g5:2 | f5:2 d5 e5 c#5 d5 | bb5:4! a5:2 | g5:2 e5 f5 d5 e5 | c6:3 bb5 a5:2 | d6:4! bb5:2 | a5:2 f5 e5 c#5:2 | d5:6',
    lines: { cnt: 'f4:4 e4:2 | d4:6 | d4:4 c4:2 | bb3:6 | a3:4 c4:2 | bb3:4 d4:2 | f4:2 g4:4 | f4:6' },
  },
  B: {
    ch: 'F | C/E | Dm | Am/C | Bb | F/A | Gm7 | C7sus:4 C7:2', scale: ['f', 'major'],
    mel: 'a5:4 c5:2 | d5 e5 c5 d5 g5:2 | f5:4 a5:2 | g5 a5 f5 g5 e5:2 | d5:3 e5 f5:2 | a5:3 g5 f5:2 | bb5:2 a5:2 g5:2 | g5:4 c5:2',
    lines: { cnt: 'f4:4 a4:2 | g4:6 | f4:4 d4:2 | c4:4 e4:2 | f4:4 d4:2 | c4:6 | d4:4 bb3:2 | c4:4 bb3:2' },
  },
  B2: {
    ch: 'F | C7/E | Dm | Dm/C | Bb | F/A | Em7b5 | A7', scale: ['f', 'major'],
    mel: 'a5:4 c6:2 | bb5 c6 a5 bb5 g5:2 | a5:4 f5:2 | g5 a5 f5 g5 d5:2 | d6:3! c6 bb5:2 | c6:3 bb5 a5:2 | bb5:2 g5:2 e5:2 | a5:6',
    lines: { cnt: 'c4:4 f4:2 | e4:6 | f4:4 a4:2 | f4:6 | d4:4 f4:2 | c4:4 f4:2 | g4:4 bb4:2 | c#5:4 e4:2' },
  },
  C: {
    ch: 'Bbmaj7 | Am7 | Gm7 | F | Ebmaj7 | Dm/F | Eb/G | A7',
    mel: 'a5:6 | g5:4 e5:2 | f5:6 | c5:4 f5:2 | g5:4 bb5:2 | a5:4 f5:2 | eb5:2 g5:2 bb5:2 | a5:4 c#5:2',
    lines: { cnt: 'd4:4 f4:2 | e4:6 | d4:4 bb3:2 | a3:6 | bb3:4 d4:2 | f4:6 | g4:4 eb4:2 | e4:6' },
  },
  /** The refrain. The same four notes, and this time it gets there. */
  H: {
    ch: 'Bbmaj7 | C | Am7 | Dm7 | Gm7 | C7 | F | A7', scale: ['f', 'major'], pu: 'd5 e5 c#5 d5', dyn: 1.04,
    mel: 'd6:4! c6 bb5 | c6:4 g5:2 | c6:4 bb5 a5 | a5:4 f5:2 | bb5:4 a5 g5 | g5:2 c6:2 bb5:2 | a5:6 | a5:6',
    lines: { cnt: 'd4:4 f4:2 | e4:6 | e4:4 g4:2 | f4:4 d4:2 | d4:4 f4:2 | e4:4 g4:2 | a4:4 f4:2 | g4:4 e4:2' },
  },
  H2: {
    ch: 'Bbmaj7 | C | A7/C# | Dm | Gm7 | F/A | Bb:2 C:4 | F', scale: ['f', 'major'], pu: 'd5 e5 c#5 d5', dyn: 1.08,
    mel: 'd6:4! c6 d6 | e6:4! c6:2 | c#6:3 d6 e6:2 | f6:4! d6:2 | d6:2 bb5:2 g5:2 | a5:4 c6:2 | bb5:2 g5:2 e5:2 | f5:6',
    lines: { cnt: 'f4:4 a4:2 | g4:6 | a4:4 g4:2 | a4:4 f4:2 | bb4:4 g4:2 | f4:6 | d4:2 e4:4 | a4:6' },
  },
};

export const MENU: SceneScore = {
  id: 'menu', title: 'Skyhearth', key: 'd', scale: 'harmonic', bpm: 104, bar: 6, accents: [1, 0.55, 0.72, 0.55, 0.78, 0.6], room: 'sky', wet: 0.8, g: 1, safe: 'd f a',
  leads: {
    piano: { inst: 'piano', g: 0.85, pan: -0.06, send: 0.35 }, ens: { inst: 'ens', g: 0.67, pan: -0.1, send: 0.5, legato: 1 }, aah: { inst: 'aah', oct: -12, g: 0.50, pan: 0.1, send: 0.55, legato: 1 }, clar: { inst: 'clar', g: 0.5, pan: 0.2, send: 0.45 },
    crystal: { inst: 'crystal', g: 1, pan: 0.05, send: 0.35, orn: 0.25 }, celesta: { inst: 'celesta', g: 0.75, pan: -0.2, send: 0.4 }, violin: { inst: 'violin', oct: -12, g: 0.62, pan: -0.25, send: 0.5, legato: 1 }, felt: { inst: 'felt', oct: -12, g: 0.85, pan: 0.1, send: 0.3 },
    glass: { inst: 'glass', g: 0.55, pan: 0.2, send: 0.6 }, cello: { inst: 'violin', g: 0.42, pan: 0.3, send: 0.5 }, harp: { inst: 'harp', g: 0.6, pan: -0.3, send: 0.4 }, flute: { inst: 'flute', g: 0.5, pan: 0.25, send: 0.5 }, lyre: { inst: 'harp', oct: 0, g: 0.55, pan: 0.35, send: 0.3 },
  },
  parts: [
    { id: 'waltz', role: 'arp', inst: 'felt', n: 3, lo: 53, hi: 69, pat: '- - 0+1+2 - 0+1+2 -', cell: 1, ring: 1.6, vel: 0.42, pan: -0.12, send: 0.25, when: { b: 0.5, in: 'A A2 B B2', turn: [2, 1] } },
    { id: 'bass', role: 'bass', inst: 'felt', lo: 38, pat: 'R _ _ _ _ -', cell: 1, pan: -0.05, send: 0.2, when: { b: 0.58, out: 'H H2 B2 J', turn: [4, 1, 2, 3] } },
    { id: 'keys', role: 'arp', inst: 'piano', n: 4, lo: 48, hi: 70, pat: 'R 2 3 4 3 2 | R 2 3 4 5 3', cell: 1, ring: 3, vel: 0.44, pan: 0.1, send: 0.3, when: { b: 0.56, in: 'H H2 B2' } },
    { id: 'porch', role: 'arp', inst: 'steel', n: 4, lo: 50, hi: 69, pat: 'd - - u d u | d - d u - u', cell: 1, ring: 1.8, vel: 0.5, pan: 0.36, send: 0.25, when: { b: 0.26, in: 'B2' } },
    { id: 'upright', role: 'bass', inst: 'bass', lo: 31, pat: 'R _ _ _ 5 - | R _ _ _ a _', cell: 1, send: 0.1, when: { b: 0.62, in: 'H H2 B2' } },
    { id: 'harp', role: 'arp', inst: 'harp', n: 4, lo: 50, hi: 74, pat: 'R 1 2 3 4 5', cell: 1, ring: 6, vel: 0.5, pan: -0.35, send: 0.45, when: { b: 0.48, out: 'H H2 J', turn: [3, 0, 1] } },
    { id: 'harp2', role: 'arp', inst: 'harp', n: 4, lo: 50, hi: 74, pat: 'R 1 2 3 4 5', cell: 1, ring: 6, vel: 0.5, pan: 0.32, send: 0.45, when: { b: 0.4, in: 'H2' } },
    { id: 'pad', role: 'pad', inst: 'strings', n: 3, lo: 50, hi: 70, pan: 0, send: 0.4, when: { b: 0.28, out: 'A' } },
    { id: 'silver', role: 'pad', inst: 'ens', n: 3, lo: 62, hi: 79, pan: 0.18, send: 0.5, when: { b: 0.18, in: 'H2' } },
    { id: 'glass', role: 'pad', inst: 'glass', n: 2, lo: 62, hi: 79, pan: 0.2, send: 0.6, when: { b: 0.2, out: 'H H2', turn: [2, 0] } },
    { id: 'dust', role: 'arp', inst: 'celesta', n: 3, lo: 72, hi: 91, pat: '- - - 2 - - | - - - - - - | - 1 - - - 2 | - - - - - -', cell: 1, ring: 6, vel: 0.35, pan: 0.45, send: 0.7, when: { b: 0.4, turn: [3, 1, 2] } },
    { id: 'kit', role: 'perc', hits: { bd: 'x.....|x....o', brush: '..o.o.|..o.oo', shaker: 'o,oo,o' }, cell: 1, fill: { brush: '..xoxx' }, fillEvery: 8, pan: 0.04, send: 0.25, when: { b: 0.34, in: 'H H2 B2' } },
    { id: 'breath', role: 'perc', hits: {}, cell: 1, into: 'H', pan: -0.2, send: 0.5, when: { b: 0.22 } },
  ],
  sections: THEME,
  form: {
    build: 'J:- A:crystal H:crystal,piano=cnt H2:ens,crystal,cello=cnt J:- B:piano,cello=cnt B2:clar,crystal/h,cello=cnt H:violin,piano,cello=cnt H2:ens,flute,cello=cnt C:glass,harp=cnt A2:felt,crystal=cnt J:- B:crystal,cello=cnt C:crystal,cello=cnt H^2:ens,crystal,cello=cnt H2^2:ens,aah,flute,cello=cnt I:- A:celesta,cello=cnt B2:violin,crystal/h,cello=cnt H:piano,flute,cello=cnt A2:crystal,lyre/h',
    wave: 'A:crystal', boss: 'A:crystal', draft: 'I:-',
  },
};

/** The Star Forge: the theme of the menu, grown up, in a hall of white stone, with everybody in it and somebody at the anvil. */
export const WORKSHOP: SceneScore = {
  id: 'workshop', title: 'Stjernesmia', key: 'd', scale: 'harmonic', bpm: 120, bar: 6, accents: [1, 0.55, 0.72, 0.55, 0.78, 0.6], room: 'hall', wet: 0.55, g: 0.93, tempo: { build: 1, wave: 1.05, boss: 1.18 }, safe: 'd f a', sig: { inst: 'crystal', orn: 0.3 },
  leads: {
    piano: { inst: 'piano', g: 0.85, pan: -0.06, send: 0.3 }, ens: { inst: 'ens', g: 0.67, pan: -0.12, send: 0.4, legato: 1 }, brass: { inst: 'brass', oct: -12, g: 0.55, pan: 0.18, send: 0.35 }, clar: { inst: 'clar', g: 0.56, pan: 0.22, send: 0.35, orn: 0.3 }, aah: { inst: 'aah', oct: -12, g: 0.58, pan: 0.05, send: 0.5, legato: 1 }, vib: { inst: 'vibes', g: 0.72, pan: 0.25, send: 0.4 }, koto: { inst: 'koto', g: 0.72, pan: -0.25, send: 0.35, orn: 0.4 },
    crystal: { inst: 'crystal', g: 0.95, pan: 0.05, send: 0.3, orn: 0.3 }, violin: { inst: 'violin', oct: 0, g: 0.6, pan: -0.3, send: 0.4 }, viola: { inst: 'violin', oct: -12, g: 0.6, pan: 0.2, send: 0.4 }, felt: { inst: 'felt', oct: -12, g: 0.8, pan: 0.1, send: 0.25 }, lyre: { inst: 'harp', g: 0.55, pan: 0.35, send: 0.25, orn: 0.3 },
    celesta: { inst: 'celesta', g: 0.7, pan: -0.2, send: 0.35 }, horn: { inst: 'horn', oct: -12, g: 0.62, pan: 0.25, send: 0.45 }, flute: { inst: 'flute', g: 0.52, pan: 0.3, send: 0.4, orn: 0.3 }, choir: { inst: 'choir', oct: -12, g: 0.5, send: 0.6 }, dulc: { inst: 'dulcimer', oct: -12, g: 0.7, pan: -0.35, send: 0.35 }, whistle: { inst: 'whistle', g: 0.42, pan: -0.1, send: 0.45 }, cello: { inst: 'violin', g: 0.42, pan: 0.3, send: 0.4 }, glass: { inst: 'glass', g: 0.5, pan: 0.2, send: 0.6 },
  },
  parts: [
    // the smith has set down the big hammer: small, steady blows, three against two
    { id: 'smith', role: 'perc', hits: { anvil_hi: 'x...o.|..o...', wood_hi: '..o...|o...o.' }, cell: 1, pan: 0.45, send: 0.35, when: { b: 0.2, w: 0.2, x: 0.34, d: 0.14 } },
    { id: 'waltz', role: 'arp', inst: 'harp', n: 3, lo: 55, hi: 72, pat: '- - 0+1+2 - 0+1+2 -', cell: 1, ring: 1, vel: 0.5, pan: -0.25, send: 0.25, when: { b: 0.4, w: 0.56, out: 'H H2' } },
    { id: 'felt', role: 'arp', inst: 'felt', n: 4, lo: 50, hi: 72, pat: 'R 1 2 3 2 1', cell: 1, ring: 3, vel: 0.45, pan: 0.12, send: 0.25, when: { b: 0.5, w: 0.36, turn: [3, 0, 1], out: 'H H2' } },
    { id: 'harp', role: 'arp', inst: 'harp', n: 4, lo: 55, hi: 79, pat: '0 1 2 3 4 5 | 6 5 4 3 2 1', cell: 1, ring: 5, vel: 0.45, pan: -0.4, send: 0.4, when: { b: 0.35, w: 0.4, turn: [3, 1, 2], out: 'H H2' } },
    { id: 'keys', role: 'arp', inst: 'piano', n: 4, lo: 48, hi: 70, pat: 'R 2 3 4 3 2 | R 2 3 4 5 3', cell: 1, ring: 2.5, vel: 0.46, pan: 0.12, send: 0.25, when: { b: 0.5, w: 0.52, in: 'H H2' } },
    { id: 'porch', role: 'arp', inst: 'steel', n: 4, lo: 50, hi: 69, pat: 'D - - u d U | D - d u - U', cell: 1, ring: 1.6, vel: 0.5, pan: 0.36, send: 0.18, when: { w: 0.38, min: 0.2, in: 'H H2 B2' } },
    { id: 'bass', role: 'bass', inst: 'ebass', lo: 28, pat: 'R _ _ _ 5 - | R _ _ 5 a _', alts: ['R _ 5 _ 8 a', 'R _ 3 _ 5 _'], cell: 1, pan: 0, send: 0.06, when: { b: 0.46, w: 0.85, x: 0 } },
    { id: 'pad', role: 'pad', inst: 'strings', n: 4, lo: 48, hi: 72, send: 0.4, when: { b: 0.24, w: 0.36, x: 0.42, d: 0.4, night: 1.2 } },
    { id: 'choir', role: 'pad', inst: 'choir', n: 3, lo: 55, hi: 74, send: 0.6, when: { w: 0.32, min: 0.6, x: 0.42, d: 0.2, out: 'H H2' } },
    { id: 'kit', role: 'perc', hits: { bd: 'X.....|X...o.', brush: '..x.x.|..x.xo', shaker: 'oooooo' }, cell: 1, fill: { bd: 'X...x.', brush: '..xxxx' }, fillEvery: 8, pan: 0.05, send: 0.15, when: { w: 0.74, min: 0.12 } },
    { id: 'bench', role: 'perc', hits: { sn: '..,.X.|..o.X,', tin: '....x.|..x...', hat: 'x.oxo.|x.oxoo' }, cell: 1, fill: { sn: 'x.xxXx' }, fills: [{ snare: 'xoxoxx' }, { tom_h: '..xx..', tom_l: '....xx' }], fillEvery: 4, pan: -0.12, send: 0.2, when: { w: 0.62, min: 0.42, x: 0.5 } },
    { id: 'doors', role: 'perc', hits: {}, cell: 1, into: 'H', pan: 0.2, send: 0.35, when: { w: 0.60, min: 0.1, b: 0.14 } },
    { id: 'pulse', role: 'arp', inst: 'spic', n: 3, lo: 57, hi: 74, pat: '0 1 2 1 2 1 | 0 2 1 2 1 2', cell: 1, ring: 1, vel: 0.58, pan: 0.38, send: 0.2, when: { w: 0.44, min: 0.62, x: 0.5 } },
    { id: 'gears', role: 'bass', inst: 'bass', lo: 28, pat: 'R u l R 5 5 | R u l R 8 5', cell: 1, stac: true, send: 0.1, when: { x: 0.95 } },
    { id: 'anvil', role: 'bass', inst: 'tongue', lo: 52, pat: 'R - - R 5 - | R - - R 8 -', cell: 1, pan: -0.3, send: 0.35, when: { x: 0.4 } },
    { id: 'gears2', role: 'bass', inst: 'horn', lo: 38, pat: 'R _ _ _ _ _', cell: 1, send: 0.35, when: { x: 0.42 } },
    { id: 'bossdrum', role: 'perc', hits: { taiko: 'X..x..|X.x.x.', boom: 'x.....|......|......|......' }, cell: 1, fill: { taiko: 'X.xxXx' }, fillEvery: 4, send: 0.3, when: { x: 0.8 } },
    { id: 'dust', role: 'arp', inst: 'glock', n: 3, lo: 76, hi: 95, pat: '- - 2 - - - | - - - - 1 - | - 0 - - - - | - - - - - -', cell: 1, ring: 6, vel: 0.35, pan: 0.5, send: 0.6, when: { b: 0.3, w: 0.24, d: 0.4, night: 1.5 } },
  ],
  sections: {
    ...THEME,
    A3: { ...THEME.A, mel: 'a5 d6 c6 bb5 a5 g5 | f5 a5 d5 e5 c#5 d5 | bb5 d6 c6 bb5 a5 g5 | e5 g5 e5 f5 d5 e5 | c6:2 a5 bb5 a5 f5 | bb5 a5 g5 a5 f5 d5 | g5 bb5 g5 f5 e5 d5 | c#5:2 e5:2 a5:2' },
    S: { ch: 'Bbmaj7 | Csus2 | Dm | Am7 | Bbmaj7 | Csus2 | A7sus | A7sus', mel: 'd6:6 | c6:4 g5:2 | a5:6 | g5:6 | f5:6 | g5:4 d5:2 | e5:6 | -:6' },
    X: {
      ch: 'Dm | Dm | Gm | A7 | Dm | F | Em7b5 | A7', mel: 'd5:2! e5:2 c#5:2 | d5:2 a5:4! | bb5:2 a5:2 g5:2 | a5:4 e5:2 | f5:2 g5:2 e5:2 | f5:2 c6:4! | bb5:4 g5:2 | a5:4 c#5:2',
      lines: { cnt: 'a4:6 | f4:6 | g4:6 | e4:4 c#4:2 | d4:6 | a4:6 | g4:4 bb4:2 | a4:6' },
    },
    X2: {
      ch: 'Dm | Bb | Eb/G | A7 | Dm/F | Gm | Em7b5 | A7', mel: 'd6:4! c#6:2 | d6:4 bb5:2 | g5:2 bb5:2 eb6:2! | c#6:4 a5:2 | a5:2 f5:2 d5:2 | g5:2 a5:2 bb5:2 | bb5:2 d6:2 g5:2 | e5:2 a5:2 c#6:2',
      lines: { cnt: 'f4:4 e4:2 | d4:4 f4:2 | eb4:6 | e4:4 g4:2 | f4:6 | d4:6 | e4:4 g4:2 | g4:4 e4:2' },
    },
  },
  form: {
    build: 'I:- A:crystal H:piano,cello=cnt A2:crystal,viola/h B:felt B2:clar,cello=cnt H2:crystal,cello=cnt I:- C:glass,cello=cnt A:lyre A2:koto,cello=cnt H:vib,cello=cnt B:flute B2:violin,cello=cnt C:crystal',
    wave: 'A:crystal,cello=cnt H:ens,crystal,cello=cnt H2:ens,brass,cello=cnt A2:violin,viola/h B:horn,flute/h B2:clar,violin/h,cello=cnt A3:lyre H:koto,ens,horn=cnt H2:ens,aah,horn=cnt C:choir,harp=cnt A:dulc,cello=cnt A3:flute A2:crystal,violin/h,cello=cnt B:viola,celesta/h B2:whistle,horn/h,cello=cnt H^2:ens,brass,horn=cnt H2^2:ens,aah,crystal,horn=cnt C:violin,cello=cnt A3:dulc,lyre/h A2:horn,violin,cello=cnt',
    boss: 'X:horn,cello=cnt X2:violin,horn/h X:choir,violin,cello=cnt A3:dulc,violin X2:horn,choir/h,cello=cnt A2:horn,violin,cello=cnt X^1:ens,horn,cello=cnt X2^1:ens,violin,cello=cnt', draft: 'S:glass S:crystal',
  },
};
// the menu's harp counter-line in the C section
WORKSHOP.leads.harp = { inst: 'harp', g: 0.6, pan: -0.3, send: 0.4 };

/** Stings, written in D and transposed to the key of the level. */
export const VICTORY: Section = {
  ch: 'Gmaj7 | A | F#m7 | Bm7 | Em7 | A7sus:3 A7:3 | D | D', scale: ['d', 'major'], pu: 'd5 e5 c#5 d5',
  mel: 'd6:4! c#6 b5 | c#6:4! a5:2 | c#6:3 d6 e6:2 | f#6:4! d6:2 | e6:2 d6:2 b5:2 | a5:3 c#6:3 | d6:6! | -:6',
  lines: { cnt: 'b3:4 d4:2 | e4:6 | e4:4 c#4:2 | d4:4 f#4:2 | g4:6 | d4:3 e4:3 | f#4:6 | -:6' },
};
/** The star goes out before the turn can finish. Then somebody opens the piano, finishes it, and the leap is still there. */
export const DEFEAT: Section = { ch: 'Dm | Dm/F', pu: 'd5 e5 c#5 d5', mel: 'a5:4 g5:2 | f5:2 d5 e5 c#5 -' };
export const AFTER: Section = { ch: 'Bbmaj7 | A7sus:3 A7:3 | D', mel: 'f5:4 e5:2 | d5:2 e5:2 c#5:2 | d5:2 a5:4!', lines: { cnt: 'd4:6 | d4:3 c#4:3 | f#4:6' } };
