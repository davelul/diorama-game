/**
 * The Vitrine theme. A moth circles (the turn: 1 2 7 1), then jumps for the light. Each time it jumps a little higher:
 * a fifth, a sixth, a seventh, and at last the octave. Every level score is grown from that turn-and-leap.
 */
import type { Score, Section } from './types';

export const THEME: Record<'I' | 'A' | 'A2' | 'B' | 'B2' | 'C', Section> = {
  I: { ch: 'Dm | Dm/C | Bbmaj7 | A7sus:4 A7:2' },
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
};

export const MENU: Score = {
  id: 'menu', title: 'Vitrine', key: 'd', scale: 'harmonic', bpm: 92, bar: 6, accents: [1, 0.55, 0.72, 0.55, 0.78, 0.6], room: 'cabinet', wet: 1, g: 1, safe: 'd f a',
  leads: {
    mbox: { inst: 'mbox', g: 1, pan: 0.05, send: 0.35, orn: 0.25 }, celesta: { inst: 'celesta', g: 0.75, pan: -0.2, send: 0.4 }, violin: { inst: 'violin', oct: -12, g: 0.62, pan: -0.25, send: 0.5, legato: 1 }, felt: { inst: 'felt', oct: -12, g: 0.85, pan: 0.1, send: 0.3 },
    glass: { inst: 'glass', g: 0.55, pan: 0.2, send: 0.6 }, cello: { inst: 'violin', g: 0.42, pan: 0.3, send: 0.5 }, harp: { inst: 'harp', g: 0.6, pan: -0.3, send: 0.4 }, flute: { inst: 'flute', g: 0.5, pan: 0.25, send: 0.5 }, toy: { inst: 'toypiano', oct: 0, g: 0.42, pan: 0.35, send: 0.3 },
  },
  parts: [
    { id: 'waltz', role: 'arp', inst: 'felt', n: 3, lo: 53, hi: 69, pat: '- - 0+1+2 - 0+1+2 -', cell: 1, ring: 1.6, vel: 0.42, pan: -0.12, send: 0.25, when: { b: 0.55, turn: [4, 1, 2, 3] } },
    { id: 'bass', role: 'bass', inst: 'felt', lo: 38, pat: 'R _ _ _ _ -', cell: 1, pan: -0.05, send: 0.2, when: { b: 0.62, turn: [4, 1, 2, 3] } },
    { id: 'harp', role: 'arp', inst: 'harp', n: 4, lo: 50, hi: 74, pat: 'R 1 2 3 4 5', cell: 1, ring: 6, vel: 0.5, pan: -0.35, send: 0.45, when: { b: 0.5, turn: [3, 0, 2] } },
    { id: 'pad', role: 'pad', inst: 'strings', n: 3, lo: 50, hi: 70, pan: 0, send: 0.4, when: { b: 0.3, turn: [4, 2, 3] } },
    { id: 'glass', role: 'pad', inst: 'glass', n: 2, lo: 62, hi: 79, pan: 0.2, send: 0.6, when: { b: 0.2, turn: [2, 0] } },
    { id: 'dust', role: 'arp', inst: 'celesta', n: 3, lo: 72, hi: 91, pat: '- - - 2 - - | - - - - - - | - 1 - - - 2 | - - - - - -', cell: 1, ring: 6, vel: 0.35, pan: 0.45, send: 0.7, when: { b: 0.4, turn: [3, 1, 2] } },
    { id: 'clock', role: 'perc', hits: { tick: 'o.......o...', tock: '....o.......' }, cell: 1, pan: 0.5, send: 0.25, when: { b: 0.14 } },
  ],
  sections: THEME,
  form: {
    build: 'I:- A:mbox A2:mbox,felt=cnt I:- B:mbox,cello=cnt B2:mbox,celesta/h,cello=cnt A2:violin,mbox=cnt C:glass,harp=cnt A:felt A2:mbox,violin/h B:felt,flute/h B2:violin,mbox/h,cello=cnt A2:mbox I:- C:mbox,cello=cnt A:celesta,cello=cnt A2:mbox,toy/h',
    wave: 'A:mbox', boss: 'A:mbox', draft: 'I:-',
  },
};

/** The full workshop: every instrument that has been hiding on the shelves, and the clock that has been counting all along. */
export const WORKSHOP: Score = {
  id: 'workshop', title: 'The Workshop', key: 'd', scale: 'harmonic', bpm: 120, bar: 6, accents: [1, 0.55, 0.72, 0.55, 0.78, 0.6], room: 'cabinet', wet: 0.9, g: 0.82, tempo: { build: 1, wave: 1.05, boss: 1.18 }, safe: 'd f a',
  leads: {
    mbox: { inst: 'mbox', g: 0.95, pan: 0.05, send: 0.3, orn: 0.3 }, violin: { inst: 'violin', oct: 0, g: 0.6, pan: -0.3, send: 0.4 }, viola: { inst: 'violin', oct: -12, g: 0.6, pan: 0.2, send: 0.4 }, felt: { inst: 'felt', oct: -12, g: 0.8, pan: 0.1, send: 0.25 }, toy: { inst: 'toypiano', g: 0.6, pan: 0.35, send: 0.25, orn: 0.3 },
    celesta: { inst: 'celesta', g: 0.7, pan: -0.2, send: 0.35 }, horn: { inst: 'horn', oct: -12, g: 0.62, pan: 0.25, send: 0.45 }, flute: { inst: 'flute', g: 0.52, pan: 0.3, send: 0.4, orn: 0.3 }, choir: { inst: 'choir', oct: -12, g: 0.5, send: 0.6 }, dulc: { inst: 'dulcimer', oct: -12, g: 0.7, pan: -0.35, send: 0.35 }, whistle: { inst: 'whistle', g: 0.42, pan: -0.1, send: 0.45 }, cello: { inst: 'violin', g: 0.42, pan: 0.3, send: 0.4 }, glass: { inst: 'glass', g: 0.5, pan: 0.2, send: 0.6 },
  },
  parts: [
    { id: 'clock', role: 'perc', hits: { tick: 'x...x.|..x...', tock: '..x...|x...x.' }, cell: 1, pan: 0.45, send: 0.2, when: { b: 0.42, w: 0.34, x: 0.5, d: 0.35 } },
    { id: 'waltz', role: 'arp', inst: 'pizz', n: 3, lo: 55, hi: 72, pat: '- - 0+1+2 - 0+1+2 -', cell: 1, ring: 1, vel: 0.5, pan: -0.25, send: 0.25, when: { b: 0.4, w: 0.62 } },
    { id: 'felt', role: 'arp', inst: 'felt', n: 4, lo: 50, hi: 72, pat: 'R 1 2 3 2 1', cell: 1, ring: 3, vel: 0.45, pan: 0.12, send: 0.25, when: { b: 0.5, w: 0.4, turn: [3, 0, 1] } },
    { id: 'harp', role: 'arp', inst: 'harp', n: 4, lo: 55, hi: 79, pat: '0 1 2 3 4 5 | 6 5 4 3 2 1', cell: 1, ring: 5, vel: 0.45, pan: -0.4, send: 0.4, when: { b: 0.35, w: 0.45, turn: [3, 1, 2] } },
    { id: 'bass', role: 'bass', inst: 'bass', lo: 28, pat: 'R _ _ _ - - | R _ _ _ a _', cell: 1, pan: 0, send: 0.1, when: { b: 0.5, w: 0.85, x: 0 } },
    { id: 'pad', role: 'pad', inst: 'strings', n: 4, lo: 48, hi: 72, send: 0.4, when: { b: 0.24, w: 0.4, x: 0.42, d: 0.4, night: 1.2 } },
    { id: 'choir', role: 'pad', inst: 'choir', n: 3, lo: 55, hi: 74, send: 0.6, when: { w: 0.3, min: 0.7, x: 0.42, d: 0.2 } },
    { id: 'kit', role: 'perc', hits: { kick: 'x.....|x....o', brush: '..x.x.|..x.xo', shaker: 'oooooo' }, cell: 1, fill: { kick: 'x...x.', brush: '..xxxx' }, fillEvery: 8, pan: 0.05, send: 0.15, when: { w: 0.55, min: 0.35 } },
    { id: 'toys', role: 'perc', hits: { snare: 'x..ox.|x.ox.o', tin: '....x.|..x...' }, cell: 1, fill: { snare: 'xoxoxx' }, fillEvery: 4, pan: -0.2, send: 0.2, when: { w: 0.34, min: 0.6, x: 0.5 } },
    { id: 'pulse', role: 'arp', inst: 'dulcimer', n: 3, lo: 57, hi: 72, pat: '0 1 0 2 0 1 0 2 0 1 0 2', cell: 0.5, ring: 1, vel: 0.5, pan: 0.4, send: 0.2, when: { w: 0.32, min: 0.75, x: 0.42 } },
    { id: 'gears', role: 'bass', inst: 'bass', lo: 28, pat: 'R u l R 5 5 | R u l R 8 5', cell: 1, stac: true, send: 0.1, when: { x: 0.95 } },
    { id: 'gears2', role: 'bass', inst: 'horn', lo: 38, pat: 'R _ _ _ _ _', cell: 1, send: 0.35, when: { x: 0.42 } },
    { id: 'bossdrum', role: 'perc', hits: { taiko: 'X..x..|X.x.x.', boom: 'x.....|......|......|......' }, cell: 1, fill: { taiko: 'X.xxXx' }, fillEvery: 4, send: 0.3, when: { x: 0.8 } },
    { id: 'dust', role: 'arp', inst: 'glock', n: 3, lo: 76, hi: 95, pat: '- - 2 - - - | - - - - 1 - | - 0 - - - - | - - - - - -', cell: 1, ring: 6, vel: 0.35, pan: 0.5, send: 0.6, when: { b: 0.3, w: 0.26, d: 0.4, night: 1.5 } },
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
    build: 'I:- A:mbox A2:mbox,viola/h B:felt B2:celesta,cello=cnt I:- C:glass,cello=cnt A:toy A2:mbox,cello=cnt B:flute B2:violin,cello=cnt C:mbox',
    wave: 'A:mbox,cello=cnt A2:violin,viola/h B:horn,flute/h B2:violin,cello=cnt A3:toy A2:mbox,violin/h,cello=cnt C:choir,harp=cnt A:dulc,cello=cnt A3:flute B:viola,celesta/h B2:whistle,horn/h,cello=cnt A2:horn,violin,cello=cnt C:violin,cello=cnt A3:dulc,toy/h A2:choir,mbox,violin/h',
    boss: 'X:horn,cello=cnt X2:violin,horn/h X:choir,violin,cello=cnt A3:dulc,violin X2:horn,choir/h,cello=cnt A2:horn,violin,cello=cnt', draft: 'S:glass S:mbox',
  },
};
// the menu's harp counter-line in the C section
WORKSHOP.leads.harp = { inst: 'harp', g: 0.6, pan: -0.3, send: 0.4 };

/** Stings, written in D and transposed to the key of the level. */
export const VICTORY: Section = {
  ch: 'D | D/F# | G | A7 | D/F# | Em7 | D/A:2 A7:4 | D | D', scale: ['d', 'major'], pu: 'd5 e5 c#5 d5',
  mel: 'a5:4! g5:2 | f#5:2 d5 e5 c#5 d5 | b5:4! a5:2 | g5:2 e5 f#5 d5 e5 | d6:4! a5:2 | b5:2 g5:2 e5:2 | a5:2 b5 a5 c#6:2 | d6:6! | -:6',
  lines: { cnt: 'f#4:4 e4:2 | d4:6 | d4:4 b3:2 | c#4:6 | d4:4 f#4:2 | g4:4 b4:2 | f#4:2 g4:4 | f#4:6 | -:6' },
};
/** The spring runs down before the phrase can finish. */
export const DEFEAT: Section = { ch: 'Dm | Dm/F | Gm | Gm', pu: 'd5 e5 c#5 d5', mel: 'a5:4 g5:2 | f5:2 d5 e5 c#5 d5 | bb5:4 a5:2 | g5:2 e5:2 -:2' };
