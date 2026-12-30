import type { InstId } from '../dsp/instruments';
import type { PercId } from '../dsp/perc';
import type { ScaleName } from '../theory';
import type { LevelId } from '@/sim/types';

export type ScoreId = 'menu' | Exclude<LevelId, 'testbed'>;
export type RoomId = 'cabinet' | 'hall' | 'outdoors';
export interface Section {
  ch: string;                          // chords, one bar per `|`
  mel?: string;                        // the tune
  pu?: string;                         // pickup played over the end of the previous bar
  lines?: Record<string, string>;      // counter-melodies and written ostinati
  scale?: [string, ScaleName];         // when the section leaves the home mode
}
/** A solo voice that can be asked to carry a tune. */
export interface Lead { inst: InstId; oct?: number /* semitones */; g: number; pan?: number; send?: number; orn?: number /* 0..1 how much it decorates */; legato?: number /* note length factor */; late?: number /* seconds behind the beat */ }
/** Gains per situation. 0/undefined = silent. */
export interface When {
  b?: number; w?: number; x?: number; d?: number;      // build, wave, boss, draft
  min?: number; max?: number;                          // intensity window, waves only
  night?: number; day?: number;                        // multipliers
  turn?: [number, ...number[]];                        // plays only in passes where pass % turn[0] is listed
}
interface PartBase { id: string; pan?: number; send?: number; when: When; late?: number }
export type Part = PartBase & (
  | { role: 'arp'; inst: InstId; n: number; lo: number; hi: number; pat: string; cell: number; oct?: number; ring?: number /* units */; vel?: number }
  | { role: 'bass'; inst: InstId; lo: number; pat: string; cell: number; stac?: boolean }
  | { role: 'pad'; inst: InstId; n: number; lo: number; hi: number }
  | { role: 'drone'; inst: InstId; notes: string; every: number }
  | { role: 'line'; inst: InstId; line: string; oct?: number; pat?: string /* used when the section has no such line; loops */ }
  | { role: 'perc'; hits: Partial<Record<PercId, string>>; cell: number; fill?: Partial<Record<PercId, string>>; fillEvery?: number }
);
export type Mode = 'build' | 'wave' | 'boss' | 'draft';
export interface Score {
  id: ScoreId; title: string;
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
  form: Record<Mode, string>;          // `A:fiddle A2:fiddle,reed/h B:- …`
}
