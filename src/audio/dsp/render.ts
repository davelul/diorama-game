/** One name per sound: `n:crystal:64` a note · `p:kick:0` percussion · `s:bow_long:2` effect · `b:sea` bed · `a:gull:1` one-shot · `i:hall` room. */
import type { Sound } from './core';
import { INST, nameOf, renderNote, type InstId } from './instruments';
import { renderPerc, type PercId } from './perc';
import { renderSfx } from './sfx';
import { renderBed, renderShot } from './ambience';
import { renderRoom, type RoomName } from './ir';

export function renderKey(key: string, sr: number): Sound {
  const [k, id, n = '0'] = key.split(':');
  switch (k) {
    case 'n': return renderNote(id as InstId, Number(n), sr);
    case 'p': return renderPerc(id as PercId, Number(n), sr);
    case 's': return renderSfx(id, Number(n), sr);
    case 'b': return renderBed(id, sr);
    case 'a': return renderShot(id, Number(n), sr);
    case 'i': return renderRoom(id as RoomName, sr);
  }
  throw new Error(`no sound "${key}"`);
}
/** The baked pitch closest to `m`. */
export const zoneOf = (inst: InstId, m: number): number => { const I = INST[inst]; return Math.min(I.hi, Math.max(I.lo, I.lo + Math.round((m - I.lo) / I.step) * I.step)); };
export const noteKey = (inst: InstId, m: number): string => `n:${nameOf(inst)}:${zoneOf(inst, m)}`;
