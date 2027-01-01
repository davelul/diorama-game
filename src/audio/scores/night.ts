/**
 * The Night Horde. One long piece for six arenas: the four-note turn once more, but now it is running.
 * Dusk is `build`, the night is `wave` (intensity = minutes and crowd: the band comes in one by one), the last stretch before morning is `boss`: a frenzy, a notch faster.
 * Written in D; every arena plays it in its own key, at its own pace, on its own instruments, with its own hands on the drums.
 */
import type { StageId } from '@/swarm/types';
import type { InstId } from '../dsp/instruments';
import { pcOf } from '../theory';
import type { Lead, Part, RoomId, Score, Section } from './types';

const PC = ['c', 'c#', 'd', 'eb', 'e', 'f', 'f#', 'g', 'ab', 'a', 'bb', 'b'];
const SECTIONS: Record<string, Section> = {
  I: { ch: 'Dm | Dm/C | Bbmaj7 | C' },
  /** out of the door, running */
  A: {
    ch: 'Dm | Dm | Bb | C | Dm | F | Gm | A7', pu: 'd5 e5 c5 d5',
    mel: 'a5:3! g5 f5:2 e5:2 | f5:3 e5 d5:4 | d5 e5 c5 d5 bb5:3! a5 | g5:3 f5 e5:4 | f5 g5 e5 f5 a5:3! g5 | a5:3 g5 f5:2 c5:2 | bb4:2 d5:2 g5:2 bb5:2 | a5:4 e5:2 c#5:2',
    lines: { cnt: 'f4:4 a4:4 | a4:4 f4:4 | f4:4 d4:4 | e4:4 g4:4 | f4:4 a4:4 | c5:4 a4:4 | d4:4 bb3:4 | e4:4 c#4:4' },
  },
  A2: {
    ch: 'Dm | C | Bb | F/A | Gm | Dm/F | Bb:4 C:4 | Dm', pu: 'd5 e5 c5 d5',
    mel: 'a5:3! g5 f5:2 a5:2 | g5:3 f5 e5:4 | f5:3 e5 d5:2 f5:2 | c5:6 f5:2 | bb5:3! a5 g5:2 d5:2 | a5:3 g5 f5:4 | d5 e5 c5 d5 g5:2 e5:2 | d5:8',
    lines: { cnt: 'd4:8 | e4:4 g4:4 | d4:4 f4:4 | f4:4 c4:4 | d4:4 g4:4 | f4:8 | f4:4 g4:4 | f4:8' },
  },
  /** the lane opens, and there are stars */
  B: {
    ch: 'Bb | F/A | C | Dm | Bb | F/A | Gm | A7sus:4 A7:4', scale: ['f', 'major'],
    mel: 'd5:3 f5 bb5:4! | a5:3 g5 f5:2 c5:2 | g5:3 e5 c5:2 g5:2 | f5:3 e5 d5:4 | d5:3 f5 bb5:2 d6:2! | c6:3 bb5 a5:4 | bb5 a5 g5 a5 bb5:2 g5:2 | a5:8',
    lines: { cnt: 'bb4:4 f4:4 | c5:4 a4:4 | c5:4 g4:4 | a4:4 f4:4 | bb4:8 | a4:4 f4:4 | d4:4 g4:4 | d5:4 c#5:4' },
  },
  /** something is standing still between the trees */
  C: {
    ch: 'Dm | Eb/D | Dm | Eb/D | Gm | Dm/A | Bb | A7', dyn: 0.88,
    mel: 'd5:6 a4:2 | eb5:6 bb4:2 | d5:4 f5:4 | eb5:8 | g5:6 d5:2 | f5:4 d5:4 | d5:2 e5:2 f5:4 | e5:8',
    lines: { cnt: 'f4:8 | g4:8 | f4:4 a4:4 | bb4:8 | bb4:4 g4:4 | a4:8 | f4:4 d4:4 | c#4:8' },
  },
  /** no tune: feet */
  R: {
    ch: 'Dm | Dm | F | G | Dm | Dm | Bb | C', scale: ['d', 'dorian'],
    mel: 'd5. - d5. f5. - g5. f5. d5. | c5. - d5. a4:5 | f5. - f5. a5. - c6. a5. f5. | g5. - g5. b5:3! g5:2 | d5. - d5. f5. - g5. a5. c6. | a5:3 g5 f5:2 d5:2 | bb5:3! a5 f5:2 d5:2 | e5:3 g5 c6:4!',
    lines: { cnt: 'a4:8 | f4:8 | a4:8 | b4:8 | a4:8 | f4:4 a4:4 | bb4:8 | g4:4 c5:4' },
  },
  /** The refrain everybody knows by now, with the Hearth somewhere far behind. */
  H: {
    ch: 'Bb | C | Am7 | Dm7 | Gm7 | C7 | F | A7', scale: ['f', 'major'], pu: 'd5 e5 c5 d5', dyn: 1.05,
    mel: 'd6:4! c6:2 bb5:2 | c6:4 g5:4 | c6:4! bb5:2 a5:2 | a5:4 f5:4 | bb5:4! a5:2 g5:2 | g5:2 c6:4 bb5:2 | a5:8 | a5:4 e5:2 c#5:2',
    lines: { cnt: 'd4:4 f4:4 | e4:8 | e4:4 g4:4 | f4:4 d4:4 | d4:4 f4:4 | e4:4 g4:4 | a4:4 f4:4 | g4:4 e4:4' },
  },
  H2: {
    ch: 'Bb | C | Dm | F/A | Bb | C | Dm | Dm', pu: 'd5 e5 c5 d5', dyn: 1.08,
    mel: 'd6:3! c6 bb5:2 d6:2 | e6:4! c6:2 g5:2 | f6:4! e6:2 d6:2 | c6:4 a5:4 | bb5:3! c6 d6:2 f6:2 | e6:4 c6:4 | d6:8 | a5:4 f5:4',
    lines: { cnt: 'f4:4 bb4:4 | g4:4 c5:4 | a4:4 d5:4 | c5:4 a4:4 | d5:4 bb4:4 | c5:4 g4:4 | a4:4 f4:4 | a4:8' },
  },
  /** The last minute before morning: the same refrain as the star sings it at home, twice as slow, high over all the running. Two halves. */
  Z: {
    ch: 'Bb | Bb | C | C | Am7 | Am7 | Dm7 | Dm7', scale: ['f', 'major'], pu: 'd5:2 e5:2 c5:2 d5:2', dyn: 1.04,
    mel: 'd6:8! | c6:4 bb5:4 | c6:8 | g5:8 | c6:8! | bb5:4 a5:4 | a5:8 | f5:8',
    lines: { cnt: 'd4:8 | f4:8 | e4:8 | g4:8 | e4:8 | g4:8 | f4:8 | d4:8' },
  },
  Z2: {
    ch: 'Gm7 | Gm7 | C7 | C7 | F | F | A7 | A7', scale: ['f', 'major'], dyn: 1.08,
    mel: 'bb5:8! | a5:4 g5:4 | g5:4 c6:4 | c6:4 bb5:4 | a5:8! | c6:4 a5:4 | a5:8 | e5:4 c#5:4',
    lines: { cnt: 'd4:8 | f4:8 | e4:8 | g4:8 | a4:8 | f4:8 | g4:8 | e4:8' },
  },
};

interface Band {
  key: string; bpm: number; room: RoomId; wet: number; g: number; title: string; swing?: number;
  /** who has the tune, who answers, and what is plucked underneath */ one: Lead; two: Lead; pluck: InstId; /** the pad */ pad: InstId; bell: InstId; /** second row of plucking, against the first */ cross: InstId; /** nobody is left to dance, but somebody still sings */ choir?: true;
  /** hands on something local */ hands: Extract<Part, { role: 'perc' }>['hits']; fill: Extract<Part, { role: 'perc' }>['hits'];
}
const BANDS: Record<StageId, Band> = {
  meadow: { title: 'Bålenga', key: 'd', bpm: 126, room: 'outdoors', wet: 0.6, g: 0.95, one: { inst: 'fiddle', g: 0.62, pan: -0.15, send: 0.35, orn: 0.25 }, two: { inst: 'flute', g: 0.62, pan: 0.25, send: 0.4 }, pluck: 'steel', cross: 'nylon', pad: 'strings', bell: 'kalimba', hands: { bodhran_d: 'X..x..x.|X..x.x..', bodhran_t: '.oo.oo.o', tamb: '..x...x.' }, fill: { bodhran_d: 'X.xXx.XX' } },
  pines: { title: 'Hviskeskogen', key: 'b', bpm: 122, room: 'hall', wet: 0.7, g: 0.95, one: { inst: 'clar', g: 0.62, pan: -0.1, send: 0.4 }, two: { inst: 'violin', g: 0.52, pan: 0.25, send: 0.45 }, pluck: 'felt', cross: 'dulcimer', pad: 'choir', bell: 'celesta', hands: { wood_lo: 'x..x..x.|x..x.x..', wood_hi: '..o..o.o', rim: '....x...' }, fill: { wood_lo: 'x.xxx.xx' } },
  fells: { title: 'Frostvidda', key: 'e', bpm: 130, room: 'outdoors', wet: 0.75, g: 0.95, one: { inst: 'whistle', g: 0.5, pan: -0.15, send: 0.5, orn: 0.2 }, two: { inst: 'horn', oct: -12, g: 0.62, pan: 0.2, send: 0.5 }, pluck: 'harp', cross: 'koto', pad: 'aah', bell: 'glock', hands: { bodhran_d: 'X...x...|X...x.x.', shaker: 'o,oxo,ox', ride: 'x...x...' }, fill: { bodhran_d: 'X.x.xxXX' } },
  dunes: { title: 'Syngesanden', key: 'a', bpm: 124, room: 'outdoors', wet: 0.5, g: 0.95, swing: 0.53, one: { inst: 'shaku', g: 0.66, pan: -0.1, send: 0.45, orn: 0.35 }, two: { inst: 'oud', g: 0.85, pan: 0.25, send: 0.3, orn: 0.3 }, pluck: 'oud', cross: 'dulcimer', pad: 'strings', bell: 'saron', hands: { doum: 'X..x....|X..xx...', tek: '..x..x.x|..x...x.', ka: '.o..o.o.' }, fill: { doum: 'X.xXx.x.', tek: '.x..xxXx' } },
  cinders: { title: 'Askeheia', key: 'c', bpm: 134, room: 'hall', wet: 0.65, g: 0.95, one: { inst: 'brass', oct: -12, g: 0.55, pan: 0.1, send: 0.35 }, two: { inst: 'violin', g: 0.52, pan: -0.25, send: 0.4 }, pluck: 'piano', cross: 'shami', pad: 'strings', bell: 'tongue', hands: { anvil_lo: 'x.....x.|x...x...', anvil_hi: '..o..o..', tin: '....x...' }, fill: { anvil_lo: 'x.x.x.xx' } },
  attic: { title: 'Nattslottet', key: 'f', bpm: 128, room: 'sky', wet: 0.55, g: 0.95, one: { inst: 'violin', g: 0.55, pan: -0.15, send: 0.35 }, two: { inst: 'crystal', g: 0.85, pan: 0.25, send: 0.4 }, pluck: 'harp', cross: 'celesta', pad: 'glass', bell: 'crystal', choir: true, hands: { wood_lo: 'x...x...', brush: '..x...x.', clave: 'o..o..o.|..o.o...', wood_hi: 'o.oo.oo.|o.oo.ooo' }, fill: { clave: 'o.oxo.xx' } },
};

const parts = (b: Band): Part[] => [
  { id: 'dark', role: 'drone', inst: 'bowbass', notes: 'd2 a2', every: 4, send: 0.3, when: { b: 0.34, w: 0.24, d: 0.34, max: 0.55 } },
  { id: 'sky', role: 'pad', inst: b.pad, n: 3, lo: 50, hi: 69, send: 0.5, when: { b: 0.3, w: 0.24, d: 0.34, x: 0.3, night: 1.25 } },
  ...(b.choir ? [{ id: 'choir', role: 'pad', inst: 'choir', n: 3, lo: 54, hi: 66, send: 0.6, when: { w: 0.25, min: 0.5, x: 0.25 } } satisfies Part] : []),
  { id: 'walk', role: 'arp', inst: b.pluck, n: 4, lo: 52, hi: 74, pat: '0 - 2 - 1 - 3 - | 0 - 2 - 4 - 3 -', cell: 1, ring: 3, vel: 0.48, pan: -0.25, send: 0.3, when: { b: 0.55, d: 0.5 } },
  { id: 'run', role: 'arp', inst: b.pluck, n: 4, lo: 52, hi: 74, pat: '0 - 2 1 3 - 2 1 0 - 2 1 4 3 2 1 | 0 - 2 1 3 - 2 1 4 - 3 2 1 2 3 2', alts: ['0 1 2 3 4 3 2 1 0 1 2 3 4 5 4 3'], cell: 0.5, ring: 1, vel: 0.5, pan: -0.3, send: 0.25, when: { w: 0.5, x: 0.45 } },
  { id: 'cross', role: 'arp', inst: b.cross, n: 3, lo: 60, hi: 79, pat: '- - 2 - - 1 - - | 0 - - 2 - - 1 -', cell: 1, ring: 2, vel: 0.46, pan: 0.36, send: 0.35, when: { b: 0.2, w: 0.42, min: 0.24, x: 0.36 } },
  { id: 'low', role: 'bass', inst: 'felt', lo: 33, pat: 'R _ _ _ _ _ 5 _ | R _ _ _ _ _ _ _', cell: 1, send: 0.2, when: { b: 0.55, w: 0.4, d: 0.45, max: 0.14 } },
  { id: 'bass', role: 'bass', inst: 'ebass', lo: 33, pat: 'R - R R - R 5 - | R - R R - R u a', alts: ['R - R 8 - R 5 a'], cell: 1, send: 0.06, when: { w: 0.9, min: 0.12, x: 0.95 } },
  { id: 'heart', role: 'perc', hits: { kick: 'x...x...' }, cell: 1, send: 0.1, when: { b: 0.3, w: 0.62, max: 0.4 } },
  { id: 'dust', role: 'perc', hits: { shaker: 'ox,xox,x' }, cell: 1, pan: 0.32, send: 0.15, when: { w: 0.34, min: 0.2, x: 0.3 } },
  { id: 'hands', role: 'perc', hits: b.hands, cell: 1, fill: b.fill, fillEvery: 4, pan: -0.2, send: 0.3, when: { w: 0.55, min: 0.08, x: 0.5, out: 'C' } },
  { id: 'kit', role: 'perc', hits: { bd: 'X...X..o|X..xX...', sn: '..X...X.|..X...X,', hat: ',x,x,x,x' }, cell: 1, fill: { sn: '..X.XxXX' }, fills: [{ tom_h: '....xx..', tom_l: '......xx' }, { sn: '....xxxx', bd: 'X...X.X.' }], fillEvery: 4, send: 0.13, when: { w: 0.7, min: 0.4, x: 0.74, out: 'C' } },
  { id: 'saw', role: 'arp', inst: 'spic', n: 3, lo: 50, hi: 69, pat: '0 0 1 0 2 0 1 0 | 0 0 1 0 2 1 0 1', cell: 1, ring: 1, vel: 0.62, pan: 0.22, send: 0.25, when: { w: 0.5, min: 0.54, x: 0.52 } },
  { id: 'drums', role: 'perc', hits: { taiko: 'X..x..X.|X..x..Xx', boom: 'x.......|........' }, cell: 1, fill: { taiko: 'X.x.xXXX' }, fills: [{ taiko: 'XxxXxxXx' }], fillEvery: 4, pan: -0.1, send: 0.35, when: { w: 0.6, min: 0.66, x: 0.62 } },
  { id: 'stab', role: 'arp', inst: 'brass', n: 3, lo: 50, hi: 67, pat: '0+1+2 - - 0+1+2 - - - - | - - - - - - 0+1+2 -', cell: 1, ring: 0.7, vel: 0.5, pan: 0.25, send: 0.3, when: { w: 0.3, min: 0.74, in: 'R H H2', x: 0.3 } },
  { id: 'crowd', role: 'pad', inst: 'aah', n: 3, lo: 57, hi: 74, send: 0.6, when: { w: 0.28, min: 0.84, out: 'C', x: 0.32 } },
  { id: 'stars', role: 'arp', inst: b.bell, n: 3, lo: 74, hi: 91, pat: '- - - - 2 - - - | - - 1 - - - - 0 | - - - - - - 2 - | - 1 - - - - - -', cell: 1, ring: 6, vel: 0.36, pan: 0.45, send: 0.55, when: { b: 0.34, w: 0.26, d: 0.4, night: 1.4 } },
  { id: 'gate', role: 'perc', hits: {}, cell: 1, into: 'R H Z', pan: -0.2, send: 0.35, when: { w: 0.45, min: 0.3, x: 0.5 } },
];

const build = (id: StageId, b: Band): Score<`night-${StageId}`> => {
  const d = (pcOf(b.key) - 2 + 12) % 12, up = d > 6 ? d - 12 : d;
  return {
    id: `night-${id}`, title: b.title, key: b.key, scale: 'aeolian', bpm: b.bpm, bar: 8, swing: b.swing, accents: [1, 0.5, 0.7, 0.55, 0.88, 0.5, 0.72, 0.58], room: b.room, wet: b.wet, g: b.g, tempo: { build: 0.88, wave: 1, boss: 1.07, draft: 0.88 }, up,
    safe: ['d', 'f', 'g', 'a', 'c'].map((p) => PC[(pcOf(p) + up + 12) % 12]).join(' '), sig: { inst: b.one.inst, oct: b.one.oct, orn: b.one.orn },
    leads: { one: b.one, two: b.two, star: { inst: 'crystal', g: 0.9, pan: 0.05, send: 0.45 }, ens: { inst: 'ens', g: 0.62, pan: -0.12, send: 0.4, legato: 1 }, low: { inst: 'horn', g: 0.55, pan: 0.15, send: 0.45 }, bell: { inst: b.bell, oct: b.bell === 'kalimba' || b.bell === 'tongue' ? 0 : 12, g: 0.5, pan: 0.35, send: 0.5 }, pluck: { inst: b.pluck, g: 0.8, pan: -0.2, send: 0.3, orn: 0.15 } },
    parts: parts(b), sections: SECTIONS,
    form: {
      build: 'I:- A:two A2:two,low=cnt C:low=cnt B:bell,low=cnt I:- A:pluck A2:two',
      wave: 'I:- A:one A2:one,low=cnt R:pluck B:two,low=cnt A:pluck,one=cnt H:ens,low=cnt C:two R:one,two/h A2:two,one/h B:one,low=cnt R:pluck,low=cnt H:one,ens/h,low=cnt H2:ens,one,low=cnt C:low=cnt A^2:one,pluck A2^2:ens,low=cnt B^2:one,two/h H^2:ens,one,low=cnt H2^2:ens,low=cnt',
      boss: 'A:ens,low=cnt R:one,pluck H:ens,one/h,low=cnt B:ens,low=cnt R:ens,low=cnt Z:star,ens,low=cnt Z2:star,ens,low=cnt H^2:ens,one,low=cnt H2^2:ens,one/h,low=cnt',
      draft: 'I:- B:bell,low=cnt I:-',
    },
  };
};
export const NIGHTS = Object.fromEntries((Object.keys(BANDS) as StageId[]).map((id) => [id, build(id, BANDS[id])])) as Record<StageId, Score<`night-${StageId}`>>;
/** Morning. The refrain in major and unhurried, as if somebody were putting the kettle on. */
export const DAWN: Section = {
  ch: 'D | A/C# | Bm7 | G | D/F# | Em7 | A7sus:4 A7:4 | D', pu: 'd5 e5 c#5 d5', scale: ['d', 'major'],
  mel: 'a5:6! f#5:2 | e5:6 c#5:2 | d5:2 e5:2 f#5:2 a5:2 | b5:6! a5:2 | a5:4 f#5:4 | g5:2 f#5:2 e5:4 | d5 e5 c#5 d5 e5:4 | d5:8',
  lines: { cnt: 'f#4:4 a4:4 | e4:8 | d4:4 f#4:4 | g4:4 d4:4 | f#4:4 d4:4 | e4:4 g4:4 | d4:4 c#4:4 | f#4:8' },
};
