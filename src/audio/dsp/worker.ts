/** The workbench behind the scenes: renders sounds off the main thread. */
import { renderKey } from './render';
const port = self as unknown as { onmessage: ((e: MessageEvent<{ key: string; sr: number }>) => void) | null; postMessage(m: unknown, t?: Transferable[]): void };
port.onmessage = ({ data: { key, sr } }) => {
  try { const s = renderKey(key, sr); port.postMessage({ key, sound: s }, s.ch.map((c) => c.buffer)); } catch (e) { port.postMessage({ key, error: String(e) }); }
};
