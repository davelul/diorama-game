/**
 * Five that come in through the big gate, each with a tune of its own: the weaver, the long march, the king of the crumbs, the one that wants the light, and the dragon whose own fire has gone out.
 * All of them bend the four-note turn: the spider lands it on a tritone, the centipede crawls it, the king swaggers it, the night owl turns the leap around and falls, and the dragon has forgotten how it goes on.
 * In the middle of every one the refrain breaks through (H), carried by an instrument from the island it happens on. Written in D; performed in the key of the island.
 * They run in `wave` mode: intensity is how much of the boss is gone, and the band fills up with it.
 */
import { pcOf } from '../theory';
import type { BossId, BossTune, Score } from './types';

type Boss = Omit<Score<BossTune>, 'room' | 'wet'>;
const same = (f: string): Score['form'] => ({ build: f, wave: f, boss: f, draft: f });
const LEADS: Score['leads'] = {
  ens: { inst: 'ens', g: 0.66, pan: -0.1, send: 0.4, legato: 1 }, violin: { inst: 'violin', g: 0.5, pan: -0.3, send: 0.4 }, brass: { inst: 'brass', g: 0.6, pan: 0.15, send: 0.35 }, horn: { inst: 'horn', oct: 0, g: 0.6, pan: 0.25, send: 0.45 }, aah: { inst: 'aah', g: 0.5, pan: 0.05, send: 0.55, legato: 1 },
};

export const SPIDER: Boss = {
  id: 'spider', title: 'The Weaver', key: 'd', scale: 'harmonic', bpm: 134, bar: 8, accents: [1, 0.5, 0.68, 0.55, 0.86, 0.5, 0.7, 0.58], g: 0.8, safe: 'd f a',
  leads: { ...LEADS, shami: { inst: 'shami', g: 0.8, pan: -0.2, send: 0.3 }, dulc: { inst: 'dulcimer', oct: -12, g: 0.75, pan: 0.3, send: 0.35 } },
  parts: [
    { id: 'web', role: 'arp', inst: 'pizz', n: 4, lo: 57, hi: 76, pat: '0 1 2 1 3 1 2 1 0 1 2 1 3 2 1 2 | 0 2 1 3 2 1 3 2 0 2 1 3 2 3 2 1', cell: 0.5, ring: 0.8, vel: 0.5, pan: -0.36, send: 0.3, when: { w: 0.5 } },
    { id: 'thread', role: 'arp', inst: 'dulcimer', n: 3, lo: 62, hi: 79, pat: '- 2 - 0 - 1 - 2 | - 0 - 2 - 1 - 0', cell: 1, ring: 1.2, vel: 0.45, pan: 0.38, send: 0.35, when: { w: 0.42, min: 0.62 } },
    { id: 'eight', role: 'perc', hits: { rim: 'x..x..x.|x..x..xo', clave: 'o.oo.oo.', wood_hi: '.o..o..o' }, cell: 1, pan: 0.3, send: 0.3, when: { w: 0.5 } },
    { id: 'bass', role: 'bass', inst: 'ebass', lo: 33, pat: 'R - R u - R 5 l | R - R u - R 8 a', alts: ['R R - R u - 5 a'], cell: 1, send: 0.08, when: { w: 0.86 } },
    { id: 'floor', role: 'bass', inst: 'bowbass', lo: 33, pat: 'R _ _ _ _ _ _ _', cell: 1, send: 0.3, when: { w: 0.42 } },
    { id: 'drum', role: 'perc', hits: { taiko: 'X.....x.|X..x..xx', boom: 'x.......|........|........|........' }, cell: 1, fill: { taiko: 'X.x.xXXX' }, fills: [{ taiko: 'XxxXxxXx' }], fillEvery: 4, send: 0.3, when: { w: 0.72 } },
    { id: 'kit', role: 'perc', hits: { bd: 'X..x..X.|X..xx...', sn: '....X..,|....X.o.', hat: 'xoxoxoxo' }, cell: 1, fill: { sn: '....XxXx' }, fills: [{ tom_h: '....xx..', tom_l: '......xx' }], fillEvery: 4, pan: 0.04, send: 0.14, when: { w: 0.66, min: 0.15, out: 'C' } },
    { id: 'dark', role: 'pad', inst: 'strings', n: 3, lo: 46, hi: 64, send: 0.4, when: { w: 0.42 } },
    { id: 'hall', role: 'pad', inst: 'choir', n: 3, lo: 57, hi: 74, send: 0.6, when: { w: 0.3, min: 0.78, out: 'C' } },
    { id: 'bite', role: 'arp', inst: 'spic', n: 3, lo: 50, hi: 69, pat: '0 0 1 0 2 0 1 0 | 0 0 1 0 2 1 0 1', cell: 1, ring: 1, vel: 0.62, pan: 0.2, send: 0.25, when: { w: 0.55, min: 0.48 } },
    { id: 'break', role: 'perc', hits: {}, cell: 1, into: 'A B H', pan: -0.2, send: 0.35, when: { w: 0.45 } },
  ],
  sections: {
    I: { ch: 'D5 | D5 | Eb/D | A7b9' },
    A: {
      ch: 'Ddim | Dm | Bb | A7 | Gm | Dm/F | Em7b5 | A7',
      mel: 'd5 eb5 c#5 d5 ab5:4! | a5:2 g5 f5 d5:4 | d5 eb5 c#5 d5 bb5:4! | a5:3 g5 e5:4 | g5 a5 f#5 g5 d6:4! | d6:3 a5 f5:4 | g5:2 bb5:2 e5:2 g5:2 | c#5:4 e5:2 a5:2',
      lines: { cnt: 'f4:8 | d4:4 a4:4 | f4:8 | c#4:4 g4:4 | bb4:8 | a4:4 d4:4 | bb4:4 g4:4 | g4:4 e4:4' },
    },
    B: {
      ch: 'Dm | Eb/D | Dm | A7/C# | Bb | Gm6 | Em7b5 | A7b9',
      mel: 'f5:2! e5 f5 a5:4 | g5:2 f5 g5 bb5:4 | a5:2 g5 a5 d6:4! | e6:4! c#6:4 | d6:3 c6 bb5:2 f5:2 | bb5:3 a5 g5:4 | bb5:2 g5:2 e5:4 | a5:4 c#5:4',
      lines: { cnt: 'd4:4 a4:4 | eb4:4 bb4:4 | f4:4 a4:4 | a4:4 g4:4 | f4:8 | e4:4 d4:4 | g4:4 bb4:4 | g4:4 e4:4' },
    },
    C: {
      ch: 'Dm | Dm | Eb | Eb | Dm | Bb | A7b9 | A7b9', dyn: 0.86,
      mel: 'd5:6 eb5:2 | d5:4 a4:4 | eb5:6 g5:2 | bb5:4 g5:4 | a5:6 f5:2 | d5:4 f5:4 | e5:4 g5:4 | c#5:8',
      lines: { cnt: 'a4:8 | f4:8 | bb4:8 | g4:8 | d5:4 a4:4 | bb4:8 | a4:4 bb4:4 | g4:8' },
    },
    H: {
      ch: 'Bbmaj7 | C | Am7 | Dm | Gm7 | A7 | Bb C | D5', scale: ['f', 'major'], pu: 'd5 e5 c#5 d5', dyn: 1.06,
      mel: 'd6:5! c6 bb5:2 | c6:5 bb5 g5:2 | c6:4 g5:2 a5:2 | a5:4 f5:4 | bb5:5 a5 g5:2 | c#6:4 e6:4! | d6:2 bb5:2 c6:2 e6:2 | d6:8',
      lines: { cnt: 'f4:4 d4:4 | e4:8 | e4:4 g4:4 | f4:4 d4:4 | d4:4 g4:4 | e4:4 g4:4 | f4:4 g4:4 | a4:8' },
    },
  },
  form: same('I:- A:sig,horn=cnt B:ens,horn=cnt A:shami,ens,horn=cnt H:sig,ens,horn=cnt C:aah,horn=cnt A:brass,sig,horn=cnt B:violin,ens,brass=cnt H^2:ens,sig,horn=cnt I:- B:brass,ens/h,horn=cnt C:dulc,horn=cnt'),
};

export const CENTIPEDE: Boss = {
  id: 'centipede', title: 'The Long March', key: 'd', scale: 'harmonic', bpm: 152, bar: 8, accents: [1, 0.55, 0.8, 0.55, 0.9, 0.55, 0.8, 0.6], g: 0.8, safe: 'd f a',
  leads: { ...LEADS, low: { inst: 'brass', oct: -12, g: 0.62, pan: -0.15, send: 0.3 }, piano: { inst: 'piano', g: 0.85, pan: -0.1, send: 0.25 } },
  parts: [
    { id: 'gallop', role: 'bass', inst: 'ebass', lo: 33, pat: 'R - R R R - R R R - R R 5 - 5 l | R - R R R - R R 8 - 8 8 5 - u l', cell: 0.5, send: 0.06, when: { w: 0.8 } },
    { id: 'floor', role: 'bass', inst: 'horn', lo: 38, pat: 'R _ _ _ _ _ _ _', cell: 1, send: 0.4, when: { w: 0.36 } },
    { id: 'legs', role: 'perc', hits: { rim: 'x.oox.oox.oox.oo' }, cell: 0.5, pan: 0.32, send: 0.2, when: { w: 0.42 } },
    { id: 'march', role: 'perc', hits: { sn: 'x..,x..,x...x.ox|x...x..,x.oox.xx', taiko: 'X.......x.......|X.......x...x.x.' }, cell: 0.5, fill: { sn: 'xoxoxoxoxxxxXxXx' }, fills: [{ taiko: 'X...x...X.x.XxXx' }], fillEvery: 4, send: 0.25, when: { w: 0.66 } },
    { id: 'kit', role: 'perc', hits: { bd: 'X...X...|X..xX...', sn: '..X...X.', hat: 'xoxoxoxo' }, cell: 1, fill: { bd: 'X.X.X.X.', sn: '..X.xxXX' }, fills: [{ tom_h: '....xx..', tom_l: '......xx' }], fillEvery: 8, pan: 0.05, send: 0.14, when: { w: 0.62, min: 0.2, out: 'C I' } },
    { id: 'saw', role: 'arp', inst: 'spic', n: 3, lo: 50, hi: 69, pat: '0 - 0 0 1 - 1 1 2 - 2 2 1 - 1 1', cell: 0.5, ring: 0.8, vel: 0.56, pan: -0.3, send: 0.25, when: { w: 0.5, min: 0.46 } },
    { id: 'dark', role: 'pad', inst: 'strings', n: 3, lo: 48, hi: 66, send: 0.4, when: { w: 0.42 } },
    { id: 'shout', role: 'arp', inst: 'brass', n: 3, lo: 55, hi: 72, pat: '0+1+2 - - - - - - - | - - - - 0+1+2 - 0+1+2 -', cell: 1, ring: 0.8, vel: 0.5, pan: 0.3, send: 0.35, when: { w: 0.34, min: 0.62, in: 'A B' } },
    { id: 'hall', role: 'pad', inst: 'aah', n: 3, lo: 57, hi: 74, send: 0.55, when: { w: 0.24, min: 0.78 } },
    { id: 'break', role: 'perc', hits: { boom: 'x.......|........|........|........' }, cell: 1, into: 'A B H', pan: -0.15, send: 0.35, when: { w: 0.5 } },
  ],
  sections: {
    I: { ch: 'D5 | D5 | D5 | Eb:4 A7:4' },
    A: {
      ch: 'Dm | Dm/C# | Dm/C | G/B | Bb | Dm/A | Em7b5 | A7',
      mel: 'd5:2! eb5 c#5 d5:2 f5:2 | a5:4! f5:4 | d5:2 eb5 c#5 d5:2 a5:2 | b5:4! g5:4 | bb5:2 a5 bb5 d6:4 | a5:2 g5 a5 f5:4 | g5:2 f5 g5 bb5:2 e5:2 | a5:4 c#5:4',
      lines: { cnt: 'f4:8 | f4:4 a4:4 | f4:8 | d4:4 g4:4 | f4:4 bb4:4 | d4:4 a4:4 | d4:4 g4:4 | e4:4 g4:4' },
    },
    B: {
      ch: 'Dm | Eb | Em7b5 | F | Gm | A7 | Bb | A7',
      mel: 'd5 f5 a5:2! f5:2 d5:2 | eb5 g5 bb5:2! g5:2 eb5:2 | e5 g5 bb5:2! d6:4 | c6:4 a5:4 | bb5:2 a5 g5 d6:4! | c#6:4 e6:4! | f6:3! d6 bb5:4 | a5:6 e5:2',
      lines: { cnt: 'a4:8 | bb4:8 | g4:8 | f4:4 a4:4 | bb4:4 g4:4 | a4:4 g4:4 | d5:4 f4:4 | c#5:4 g4:4' },
    },
    C: {
      ch: 'D5 | Eb/D | D5 | C/D | D5 | Eb/D | Em7b5 | A7', dyn: 0.88,
      mel: 'd5:8 | eb5:4 g5:4 | d5:8 | c5:4 e5:4 | a5:6 d5:2 | bb5:4 g5:4 | g5:4 e5:4 | c#5:8',
      lines: { cnt: 'a4:8 | bb4:8 | a4:8 | g4:8 | d5:8 | eb5:4 bb4:4 | d5:4 bb4:4 | g4:8' },
    },
    H: {
      ch: 'Bbmaj7 | C | Am7 | Dm | Gm7 | A7 | Bb C | D5', scale: ['f', 'major'], pu: 'd5 e5 c#5 d5', dyn: 1.06,
      mel: 'd6:6! c6 bb5 | c6:4 g5:4 | c6:4 g5:2 a5:2 | a5:6 f5:2 | bb5:6 a5 g5 | c#6:4 e6:4! | f6:3! d6 e6:3 c6 | d6:8',
      lines: { cnt: 'f4:4 d4:4 | e4:8 | e4:4 g4:4 | f4:4 d4:4 | d4:4 g4:4 | e4:4 g4:4 | bb4:4 g4:4 | a4:8' },
    },
  },
  form: same('I:- A:low,horn=cnt A:brass,sig,horn=cnt B:ens,horn=cnt H:sig,ens,horn=cnt C:horn A:low,ens,horn=cnt B:violin,ens,brass=cnt H^2:ens,sig,horn=cnt C:aah,horn=cnt A:piano,brass,horn=cnt B:brass,ens,horn=cnt'),
};

export const MOUSE: Boss = {
  id: 'mouse', title: 'The King of the Crumbs', key: 'd', scale: 'harmonic', bpm: 184, bar: 12, accents: [1, 0.5, 0.64, 0.84, 0.5, 0.64, 0.94, 0.5, 0.64, 0.84, 0.5, 0.66], g: 0.92, safe: 'd f a',
  leads: { ...LEADS, tuba: { inst: 'brass', oct: -12, g: 0.6, pan: -0.15, send: 0.25 }, clar: { inst: 'clar', g: 0.62, pan: 0.22, send: 0.3, orn: 0.4 }, squeak: { inst: 'whistle', g: 0.4, pan: 0.35, send: 0.4, orn: 0.5 }, pizz: { inst: 'pizz', g: 0.8, pan: -0.25, send: 0.3 } },
  parts: [
    { id: 'strut', role: 'bass', inst: 'ebass', lo: 33, pat: 'R _ - 5 _ - 8 _ - 5 _ a | R _ - 5 _ R 8 _ 5 u _ l', alts: ['R _ 3 5 _ - 8 _ 5 3 _ a'], cell: 1, send: 0.06, when: { w: 0.9 } },
    { id: 'tuba', role: 'bass', inst: 'horn', lo: 38, pat: 'R _ - - - - 5 _ - - - -', cell: 1, send: 0.3, when: { w: 0.5 } },
    { id: 'pah', role: 'arp', inst: 'pizz', n: 3, lo: 57, hi: 74, pat: '- - - 0+1+2 - - - - - 0+1+2 - 2 | - - - 0+1+2 - 0 - - 1 0+1+2 - -', cell: 1, ring: 1, vel: 0.55, pan: -0.32, send: 0.25, when: { w: 0.62 } },
    { id: 'stomp', role: 'perc', hits: { bd: 'X.....x..o..|X.....x.....', clap: '...x.....x..', taiko: 'X...........|X.....x..x.x' }, cell: 1, fill: { taiko: 'X..x..x.xXxX' }, fillEvery: 4, send: 0.22, when: { w: 0.68 } },
    { id: 'kit', role: 'perc', hits: { sn: '...X..,..X..|...X..,..X.o', hat: 'x.ox.ox.ox.o', tamb: '..o..o..o..o' }, cell: 1, fill: { sn: '...X..x.xXxX' }, fills: [{ tom_h: '......x.x...', tom_l: '.........x.x' }], fillEvery: 4, pan: 0.05, send: 0.14, when: { w: 0.62, min: 0.15, out: 'C' } },
    { id: 'larder', role: 'perc', hits: { wood_hi: '.....o.....o|..o..o......', tin: '........o...|............' }, cell: 1, pan: 0.42, send: 0.3, when: { w: 0.42 } },
    { id: 'stab', role: 'arp', inst: 'brass', n: 3, lo: 55, hi: 72, pat: '- - - 0+1+2 - - - - - - - 0+1+2 | - - - - - - - - 0+1+2 0+1+2 - -', cell: 1, ring: 0.9, vel: 0.5, pan: 0.28, send: 0.3, when: { w: 0.34, min: 0.48, in: 'A B' } },
    { id: 'scurry', role: 'arp', inst: 'spic', n: 3, lo: 55, hi: 74, pat: '0 - 1 2 - 1 0 - 1 2 - 1 | 0 1 2 0 1 2 0 1 2 1 0 1', cell: 1, ring: 1, vel: 0.56, pan: -0.2, send: 0.25, when: { w: 0.5, min: 0.64 } },
    { id: 'dark', role: 'pad', inst: 'strings', n: 3, lo: 50, hi: 68, send: 0.4, when: { w: 0.32 } },
    { id: 'break', role: 'perc', hits: {}, cell: 1, into: 'A B H', pan: -0.15, send: 0.35, when: { w: 0.45 } },
  ],
  sections: {
    I: { ch: 'D5 | D5 | D5 | A7' },
    A: {
      ch: 'Dm | Dm | Gm | A7 | Dm | Bb7 | Em7b5:6 A7:6 | Dm',
      mel: 'd5:2! e5 c#5:2 d5 a5:3 f5:3 | ab5 g5:2 f5:3 d5:6 | g5:2! a5 f#5:2 g5 d6:3 bb5:3 | c#6:2 bb5 a5:2 g5 e5:6 | d5:2! e5 c#5:2 d5 a5:3 d6:3 | d6:2 c6 ab5:2 f5 d5:6 | e5:2 g5 bb5:2 g5 a5:2 g5 c#5:3 | d5:9 -:3',
      lines: { cnt: 'f4:6 a4:6 | f4:12 | bb4:6 g4:6 | e4:12 | f4:12 | f4:6 ab4:6 | g4:6 e4:6 | a4:12' },
    },
    B: {
      ch: 'Bb | F/A | Gm | Dm | Eb | Bb/D | Em7b5 | A7',
      mel: 'f5:3 d5:3 bb5:6! | a5:3 c6:3 f5:6 | g5:3 bb5:3 d6:6! | a5:6 f5:6 | g5:2 ab5 g5:2 eb5 bb5:6 | f5:2 g5 f5:2 d5 bb5:6 | g5:3 bb5:3 e5:6 | a5:6 c#5:6',
      lines: { cnt: 'bb4:6 f4:6 | c5:6 a4:6 | bb4:12 | d4:6 a4:6 | bb4:6 g4:6 | f4:12 | e4:6 g4:6 | e4:6 g4:6' },
    },
    C: {
      ch: 'Dm | Dm | Dm | A7 | Gm | Dm | Em7b5 | A7', dyn: 0.84,
      mel: 'd5:2. -:1 f5:2. -:1 e5:2. -:1 d5:2. -:1 | a5:3 -:3 a5:3 -:3 | d5:2. -:1 f5:2. -:1 a5:2. -:1 d6:2. -:1 | c#6:6 -:6 | bb5:2. -:1 g5:2. -:1 d5:2. -:1 g5:2. -:1 | f5:3 -:3 a5:3 -:3 | g5:2. -:1 e5:2. -:1 bb5:2. -:1 g5:2. -:1 | a5:6 -:6',
      lines: { cnt: 'a4:12 | f4:12 | a4:12 | g4:12 | d4:12 | d4:12 | d4:12 | e4:12' },
    },
    H: {
      ch: 'Bbmaj7 | C | Am7 | Dm | Gm7 | A7 | Bb:6 C:6 | D5', scale: ['f', 'major'], pu: 'd5:2 e5 c#5:2 d5', dyn: 1.06,
      mel: 'd6:9! c6:3 | c6:6 bb5:3 g5:3 | c6:6 g5:3 a5:3 | a5:9 f5:3 | bb5:6 a5:3 g5:3 | c#6:6 e6:6! | d6:3 bb5:3 c6:3 e6:3 | d6:12',
      lines: { cnt: 'f4:6 d4:6 | e4:12 | e4:6 g4:6 | f4:6 d4:6 | d4:6 g4:6 | e4:6 g4:6 | f4:6 g4:6 | a4:12' },
    },
  },
  form: same('I:- A:tuba,horn=cnt A:brass,squeak,horn=cnt B:clar,horn=cnt H:sig,ens,horn=cnt C:pizz,squeak A:tuba,clar,horn=cnt B:ens,clar,brass=cnt H^2:ens,sig,horn=cnt A:brass,ens,horn=cnt C:clar B:squeak,ens,horn=cnt'),
};

export const HAWKMOTH: Boss = {
  id: 'hawkmoth', title: 'Toward the Light', key: 'd', scale: 'harmonic', bpm: 172, bar: 6, accents: [1, 0.5, 0.62, 0.5, 0.7, 0.55], g: 0.8, safe: 'd f a',
  leads: { ...LEADS, celesta: { inst: 'celesta', g: 0.8, pan: 0.3, send: 0.45 }, hi: { inst: 'ens', oct: 12, g: 0.4, pan: 0.2, send: 0.5, legato: 1 } },
  parts: [
    { id: 'waltz', role: 'arp', inst: 'pizz', n: 3, lo: 57, hi: 74, pat: '- - 0+1+2 - 0+1+2 -', cell: 1, ring: 1, vel: 0.52, pan: -0.3, send: 0.3, when: { w: 0.52 } },
    { id: 'bass', role: 'bass', inst: 'ebass', lo: 33, pat: 'R _ _ _ - - | R _ _ _ 5 a', cell: 1, send: 0.08, when: { w: 0.9 } },
    { id: 'floor', role: 'bass', inst: 'bowbass', lo: 33, pat: 'R _ _ _ _ _', cell: 1, send: 0.35, when: { w: 0.38 } },
    { id: 'wings', role: 'arp', inst: 'spic', n: 4, lo: 57, hi: 77, pat: '0 1 2 3 2 1 | 0 2 1 3 2 3', cell: 1, ring: 1, vel: 0.56, pan: 0.32, send: 0.3, when: { w: 0.5, min: 0.1 } },
    { id: 'dust', role: 'perc', hits: { shaker: 'o.o,o.o,o.o,', seeds: 'o.....o.....' }, cell: 0.5, pan: -0.4, send: 0.4, when: { w: 0.3 } },
    { id: 'drum', role: 'perc', hits: { taiko: 'X.....|....x.|X.....|..x.x.', boom: 'x.....|......|......|......|......|......|......|......' }, cell: 1, fill: { taiko: 'X.xxXx' }, fillEvery: 8, send: 0.35, when: { w: 0.72 } },
    { id: 'kit', role: 'perc', hits: { bd: 'X.....|X...o.', sn: '..x.x.|..x.xo', hat: 'x.x.x.' }, cell: 1, fill: { sn: 'x.xxXx' }, fills: [{ tom_h: '..xx..', tom_l: '....xx' }], fillEvery: 8, pan: 0.05, send: 0.18, when: { w: 0.56, min: 0.2, out: 'C' } },
    { id: 'dark', role: 'pad', inst: 'strings', n: 3, lo: 48, hi: 67, send: 0.45, when: { w: 0.44 } },
    { id: 'choir', role: 'pad', inst: 'aah', n: 3, lo: 57, hi: 75, send: 0.6, when: { w: 0.24, min: 0.55 } },
    { id: 'glow', role: 'arp', inst: 'celesta', n: 4, lo: 69, hi: 91, pat: '- - 2 - 1 - | - - - 3 - - | - 0 - - 2 - | - - - - - 1', cell: 1, ring: 5, vel: 0.36, pan: 0.45, send: 0.6, when: { w: 0.4, min: 0.74 } },
    { id: 'break', role: 'perc', hits: { crash: 'o.....|......|......|......|......|......|......|......' }, cell: 1, pan: -0.15, send: 0.4, when: { w: 0.4 } },
  ],
  sections: {
    I: { ch: 'Dm | Dm | Bb/D | Bb/D | Gm/D | Gm/D | A7 | A7' },
    A: {
      ch: 'Dm | Dm | Bb | Bb | Gm | Gm | A7 | A7 | Dm | Dm/C | Bb | F/A | Gm | Em7b5 | A7 | A7', pu: 'd6 e6 c#6 d6',
      mel: 'd5:6! | f5:4 a5:2 | d6:4 bb5:2 | f5:6 | bb5:6! | a5:2 g5:2 d5:2 | e5:4 g5:2 | a5:6 | d5:6! | f5:4 a5:2 | d6:4! f6:2 | c6:4 a5:2 | bb5:4 g5:2 | e5:2 g5:2 bb5:2 | a5:4 e5:2 | c#5:6',
      lines: { cnt: 'a4:6 | d4:6 | f4:6 | d4:6 | d4:6 | g4:6 | a4:6 | c#4:6 | a4:6 | f4:6 | f4:6 | f4:6 | d4:6 | bb4:6 | g4:6 | e4:6' },
    },
    B: {
      ch: 'Dm | C | Bb | A7 | Dm | C | Bb | A7 | Gm | Gm | F | F | Em7b5 | Em7b5 | A7 | A7',
      mel: 'a5:4 d6:2! | g5:4 c6:2 | f5:4 bb5:2 | e5:4 a5:2 | f5:2 a5:2 d6:2! | e5:2 g5:2 c6:2 | d5:2 f5:2 bb5:2 | c#5:2 e5:2 a5:2 | d6:6! | bb5:4 g5:2 | c6:6 | a5:4 f5:2 | bb5:6 | g5:4 e5:2 | a5:6 | e6:6!',
      lines: { cnt: 'd4:6 | e4:6 | f4:6 | g4:6 | a4:6 | g4:6 | f4:6 | g4:6 | g4:6 | d4:6 | f4:6 | c5:6 | d5:6 | bb4:6 | c#5:6 | g4:6' },
    },
    C: {
      ch: 'Bbmaj7 | Bbmaj7 | A7/C# | A7/C# | Dm | Dm | Gm | A7', dyn: 0.86,
      mel: 'd6:6 | a5:4 f5:2 | e5:6 | g5:4 a5:2 | f5:6 | a5:4 d6:2 | bb5:6 | c#6:6',
      lines: { cnt: 'f4:6 | d4:6 | c#5:6 | e4:6 | d5:6 | f4:6 | d4:6 | e4:6' },
    },
    H: {
      ch: 'Bbmaj7 | Bbmaj7 | C | C | Am7 | Am7 | Dm | Dm | Gm7 | Gm7 | A7 | A7 | Bb | C | D5 | D5', scale: ['f', 'major'], pu: 'd5 e5 c#5 d5', dyn: 1.06,
      mel: 'd6:6! | d6:2 c6:2 bb5:2 | c6:6 | g5:6 | c6:6 | c6:2 g5:2 a5:2 | a5:6 | f5:6 | bb5:6 | bb5:2 a5:2 g5:2 | c#6:6 | e6:6! | d6:4 f6:2 | e6:4 c6:2 | d6:6 | ~:6',
      lines: { cnt: 'f4:6 | d4:6 | e4:6 | c4:6 | e4:6 | e4:6 | f4:6 | d4:6 | d4:6 | g4:6 | e4:6 | g4:6 | f4:6 | g4:6 | a4:6 | d4:6' },
    },
  },
  form: same('I:- A:ens,horn=cnt B:sig,ens,horn=cnt A:aah,ens,horn=cnt H:sig,ens,horn=cnt C:celesta,horn=cnt B:brass,ens,horn=cnt A:violin,hi,horn=cnt H^2:ens,sig,horn=cnt C:aah,horn=cnt B:hi,brass,horn=cnt'),
};

/**
 * The Ash Dragon. Cold ash to begin with: low strings, slow wing beats, and a horn that tries the tune and breaks off, again and again (`early`).
 * When she has lost a third of herself she remembers it, and from there on it is whole. 0.59 on the scale of intensity is her second phase: 0.35 + 0.65 × 0.38 gone.
 */
const WAKES = 0.59;
export const DRAGON: Boss = {
  id: 'dragon', title: 'The Ash Dragon', key: 'd', scale: 'harmonic', bpm: 92, bar: 8, accents: [1, 0.5, 0.66, 0.55, 0.84, 0.5, 0.7, 0.58], g: 0.8, safe: 'd f a',
  leads: { ...LEADS, call: { inst: 'horn', oct: -12, g: 0.92, pan: 0.1, send: 0.5 }, cello: { inst: 'violin', g: 0.42, pan: 0.3, send: 0.45 } },
  parts: [
    { id: 'ash', role: 'pad', inst: 'strings', n: 3, lo: 43, hi: 60, pan: -0.08, send: 0.45, when: { w: 0.62 } },
    { id: 'floor', role: 'bass', inst: 'bowbass', lo: 31, pat: 'R _ _ _ _ _ _ _', cell: 1, send: 0.35, when: { w: 0.5 } },
    { id: 'pulse', role: 'arp', inst: 'spic', n: 3, lo: 45, hi: 62, pat: '0 - 0 0 - 0 0 - | 0 - 0 0 - 0 1 0', cell: 1, ring: 1, vel: 0.5, pan: -0.28, send: 0.3, when: { w: 0.52 } },
    { id: 'wingbeat', role: 'perc', hits: { taiko: 'X.......|X....ox.', boom: 'x.......|........', swish: '......x.|......x.' }, cell: 1, fill: { taiko: 'X..x.xXx' }, fills: [{ taiko: 'X.x.x.Xx' }], fillEvery: 4, send: 0.35, when: { w: 0.74 } },
    { id: 'cinder', role: 'perc', hits: { seeds: 'o,.,o,..|.,o,.,o.', anvil_lo: '........|....o...' }, cell: 1, pan: 0.38, send: 0.4, when: { w: 0.5 } },
    { id: 'hall', role: 'pad', inst: 'choir', n: 3, lo: 50, hi: 69, send: 0.6, when: { w: 0.26, min: 0.5 } },
    { id: 'bass', role: 'bass', inst: 'ebass', lo: 31, pat: 'R _ - R - R 5 _ | R _ - R - R u l', alts: ['R _ - R 8 _ 5 a'], cell: 1, send: 0.07, when: { w: 0.86, min: 0.45 } },
    { id: 'kit', role: 'perc', hits: { bd: 'X..X..o.|X..X.X..', sn: '....X..,|....X...', hat: 'x.x.x.xo' }, cell: 1, fill: { sn: '....X.xX' }, fills: [{ tom_h: '....xx..', tom_l: '......xx' }], fillEvery: 4, pan: 0.04, send: 0.18, when: { w: 0.66, min: WAKES, out: 'C' } },
    { id: 'wings', role: 'arp', inst: 'spic', n: 3, lo: 57, hi: 74, pat: '0 1 2 1 0 1 2 1 0 1 2 1 0 2 1 2 | 2 1 0 1 2 1 0 1 2 1 0 1 2 1 2 0', cell: 0.5, ring: 0.9, vel: 0.52, pan: 0.32, send: 0.3, when: { w: 0.48, min: WAKES } },
    { id: 'furnace', role: 'bass', inst: 'brass', lo: 41, pat: 'R _ _ _ _ _ u _ | R _ _ _ 5 _ l _', cell: 1, pan: -0.15, send: 0.3, when: { w: 0.34, min: 0.76 } },
    { id: 'break', role: 'perc', hits: {}, cell: 1, into: 'A B H', pan: -0.2, send: 0.4, when: { w: 0.42, min: 0.45 } },
  ],
  sections: {
    I: { ch: 'D5 | D5 | Eb/D | A7' },
    A: {
      ch: 'Dm | Dm/C | Bb | Gm/Bb | Dm/A | Gm | Em7b5 | A7',
      mel: 'd5:3 e5 c#5:2 d5:2 | a5:6! g5:2 | f5:3 g5 e5:2 f5:2 | d5:6 a4:2 | d5:3 e5 f5:2 a5:2 | bb5:6! a5:2 | g5:3 f5 e5:2 bb5:2 | a5:4 c#5:4',
      early: { under: WAKES, mel: 'd5:3 e5 c#5 -:3 | -:8 | d5:3 e5 c#5:2 d5 -:1 | -:8 | d5:3 e5 f5:2 a5 -:1 | -:8 | g5:3 f5 e5 -:3 | -:8' },
      lines: { cnt: 'f4:8 | a4:4 f4:4 | d4:8 | bb3:4 d4:4 | f4:8 | d4:4 g4:4 | bb4:4 g4:4 | e4:4 g4:4' },
    },
    B: {
      ch: 'Bb | F/A | Gm | Dm | Eb | Bb/D | Em7b5 | A7',
      mel: 'bb5:5! a5 g5:2 | a5:4 f5:4 | g5:5 f5 d5:2 | f5:6 d5:2 | g5:5! f5 eb5:2 | f5:4 bb5:4 | g5:4 bb5:2 d6:2 | c#6:8!',
      early: { under: WAKES, mel: 'bb5:3 a5 -:4 | -:8 | g5:3 f5 -:4 | -:8 | g5:5 f5 eb5 -:1 | -:8 | e5:3 g5 -:4 | -:8' },
      lines: { cnt: 'd4:4 f4:4 | c4:4 f4:4 | bb3:4 d4:4 | a3:4 f4:4 | bb3:4 g4:4 | d4:4 f4:4 | e4:4 g4:4 | e4:4 g4:4' },
    },
    C: {
      ch: 'Dm | Eb/D | Dm | Eb/D | Gm | Dm/A | Bb | A7', dyn: 0.86,
      mel: 'd5:8 | eb5:6 bb4:2 | a4:4 d5:4 | g5:8 | bb4:4 d5:4 | f5:6 d5:2 | d5:4 f5:4 | e5:8',
      early: { under: WAKES, mel: 'd5:5 -:3 | -:8 | a4:4 d5 -:3 | -:8 | bb4:4 d5 -:3 | -:8 | d5:4 -:4 | -:8' },
      lines: { cnt: 'a4:8 | g4:8 | f4:8 | bb4:4 g4:4 | d4:8 | a4:4 f4:4 | f4:4 bb4:4 | c#4:4 g4:4' },
    },
    H: {
      ch: 'Bbmaj7 | C | Am7 | Dm | Gm7 | A7 | Bb C | D5', scale: ['f', 'major'], pu: 'd5 e5 c#5 d5', dyn: 1.06,
      mel: 'd6:6! c6 bb5 | c6:5 bb5 g5:2 | c6:4 g5:2 a5:2 | a5:6 f5:2 | bb5:5 a5 g5:2 | c#6:4 e6:4! | f6:4! e6:2 c6:2 | d6:8',
      early: { under: WAKES, mel: 'a5:5 -:3 | -:8 | g5:3 a5 -:4 | -:8 | bb5:3 a5 -:4 | -:8 | f5:3 e5 -:4 | d5:6 -:2' },
      lines: { cnt: 'f4:4 d4:4 | e4:8 | e4:4 g4:4 | f4:4 d4:4 | d4:4 g4:4 | e4:4 g4:4 | f4:4 g4:4 | a4:8' },
    },
  },
  form: same('I:- A:call,cello=cnt B:call,cello=cnt H:call,sig,cello=cnt A:call,ens,cello=cnt C:aah,cello=cnt B:ens,brass,cello=cnt H^2:ens,sig,horn=cnt A:brass,call,cello=cnt C:sig,cello=cnt B:brass,ens/h,horn=cnt'),
};

export const BOSSES: Record<BossId, Boss> = { spider: SPIDER, centipede: CENTIPEDE, mouse: MOUSE, hawkmoth: HAWKMOTH, ...{ dragon: DRAGON } /* spread, so that it may be here before the rules know her */ };
export const isBoss = (t: string): t is BossId => t in BOSSES;
const PC = ['c', 'c#', 'd', 'eb', 'e', 'f', 'f#', 'g', 'ab', 'a', 'bb', 'b'];
/** The boss as it sounds on this island: in its key, in its room, and with one of its own instruments answering. */
export function bossScore(kind: BossId, host: Score): Score<`${BossId}@${string}`> {
  const b = BOSSES[kind], d = (pcOf(host.key) - pcOf(b.key) + 12) % 12, up = d > 6 ? d - 12 : d;
  return { ...b, id: `${kind}@${host.id}`, room: host.room, wet: Math.min(1, host.wet), up, safe: b.safe.split(' ').map((p) => PC[(pcOf(p) + up + 12) % 12]).join(' '), key: PC[(pcOf(b.key) + up + 12) % 12], leads: { ...b.leads, sig: { inst: 'violin', g: 0.7, pan: -0.15, send: 0.35, ...host.sig } } };
}
