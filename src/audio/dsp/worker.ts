/** The workbench behind the scenes: renders sounds, and reads scores ahead, off the main thread. */
import { planFor } from '../plan';
import { SCORES, type ScoreId } from '../scores';
import { renderKey } from './render';
const port = self as unknown as { onmessage: ((e: MessageEvent<{ key: string; sr: number }>) => void) | null; postMessage(m: unknown, t?: Transferable[]): void };
port.onmessage = ({ data: { key, sr } }) => {
  try { if (key.startsWith('plan:')) { port.postMessage({ key, plan: planFor(SCORES[key.slice(5) as ScoreId]) }); return; } const s = renderKey(key, sr); port.postMessage({ key, sound: s }, s.ch.map((c) => c.buffer)); } catch (e) { port.postMessage({ key, error: String(e) }); }
};
