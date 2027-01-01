import type { InstId } from '../dsp/instruments';
import type { PercId } from '../dsp/perc';
import type { ScaleName } from '../theory';
import type { EnemyId, LevelId } from '@/sim/types';

export type ScoreId = 'menu' | Exclude<LevelId, 'testbed'>;
/** The five that get music of their own. */
export type BossTune = 'spider' | 'centipede' | 'mouse' | 'hawkmoth' | 'dragon';
/** …of whom these exist in the rules so far. */
export type BossId = Extract<EnemyId, BossTune>;
export type RoomId = 'sky' | 'hall' | 'outdoors';
export interface Section {
  ch: string;                          // chords, one bar per `|`
  mel?: string;                        // the tune
  pu?: string;                         // pickup played over the end of the previous bar
  lines?: Record<string, string>;      // counter-melodies and written ostinati
  scale?: [string, ScaleName];         // when the section leaves the home mode
  dyn?: number;                        // how hard everybody leans in here; 1 = as marked
  early?: { under: number; mel: string };   // in a wave, while the intensity is below `under`, the tune is this instead: it has not learned the rest yet
}
/** A solo voice that can be asked to carry a tune. */
export interface Lead { inst: InstId; oct?: number /* semitones */; g: number; pan?: number; send?: number; orn?: number /* 0..1 how much it decorates */; legato?: number /* note length factor */; late?: number /* seconds behind the beat */; with?: { inst: InstId; oct: number; g: number } /* somebody who plays every note along, softer */ }
/** Gains per situation. 0/undefined = silent. */
export interface When {
  b?: number; w?: number; x?: number; d?: number;      // build, wave, boss, draft
  min?: number; max?: number;                          // intensity window, waves only
  night?: number; day?: number;                        // multipliers
  air?: number;                                        // plays only while something with wings is out (waves, bosses), or expected (build, softer)
  turn?: [number, ...number[]];                        // plays only in passes where pass % turn[0] is listed
  in?: string; out?: string;                           // plays only in / stays out of these sections: 'H H2'
}
interface PartBase { id: string; pan?: number; send?: number; when: When; late?: number }
export type Part = PartBase & (
  | { role: 'arp'; inst: InstId; n: number; lo: number; hi: number; pat: string; cell: number; oct?: number; ring?: number /* units */; vel?: number; alts?: string[] /* one-bar variations, now and then */ }
  | { role: 'bass'; inst: InstId; lo: number; pat: string; cell: number; stac?: boolean; alts?: string[] }
  | { role: 'pad'; inst: InstId; n: number; lo: number; hi: number }
  | { role: 'drone'; inst: InstId; notes: string; every: number }
  | { role: 'line'; inst: InstId; line: string; oct?: number; pat?: string /* used when the section has no such line; loops */ }
  | { role: 'perc'; hits: Partial<Record<PercId, string>>; cell: number; fill?: Partial<Record<PercId, string>>; fills?: Partial<Record<PercId, string>>[] /* more of them, drawn at random */; fillEvery?: number; into?: string /* a cymbal breathes in before these sections and breaks when they begin */ }
);
export type Mode = 'build' | 'wave' | 'boss' | 'draft';
export interface Score<I extends string = string> {
  id: I; title: string;
  key: string; scale: ScaleName;
  bpm: number;                         // quarter = two units
  bar: number;                         // units per bar
  swing?: number;                      // 0.5 straight … 0.66 triplet
  accents: number[];                   // metric weight per unit
  room: RoomId; wet: number;           // reverb
  g: number;                           // loudness trim, set by measurement
  tempo?: Partial<Record<Mode, number>>;
  safe: string;                        // pitch classes that sit on every chord: tuned sound effects live here
  leads: Record<string, Lead>;
  parts: Part[];
  sections: Record<string, Section>;
  sig?: Pick<Lead, 'inst' | 'oct' | 'orn' | 'with'>;   // the instrument this island lends to whatever boss walks in
  up?: number;                         // semitones added in performance: written in one key, played in another
  form: Record<Mode, string>;          // `A:fiddle A2:fiddle,reed/h H^2:violin B:- …` (^n = n semitones up)
}

export type SceneScore = Score<ScoreId>;
