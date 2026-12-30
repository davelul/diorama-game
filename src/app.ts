/** Application shell: boots engine, runs labs, and drives menu ⇄ game. */
import { Engine } from '@/render/engine';
import { QUALITY, type QualityName } from '@/render/quality';
import { FramePacer } from '@/game/pacer';

declare global { interface Window { __v?: { ready: Promise<void>; error?: string; step(sec: number, frames?: number): Promise<void>; set?(q: string): void; engine: Engine; game?: unknown } } }

export async function boot(): Promise<void> {
  const p = new URLSearchParams(location.search);
  const manual = p.has('shot');
  const q = QUALITY[(p.get('q') as QualityName) ?? 'high'] ?? QUALITY.high;
  let engine: Engine; try { engine = new Engine(document.getElementById('stage')!, q, { preserve: manual }); } catch (e) { await closed(e); throw e; }
  let tick: (dt: number) => void = () => {};
  const step = async (sec: number, frames = 1): Promise<void> => { const n = Math.max(1, Math.round(sec * 30)); for (let i = 0; i < n; i++) { tick(1 / 30); if (i < n - frames) for (const f of engine.preRender) f(engine.renderer, 1 / 30); else engine.render(); } };
  const ready = (async () => {
    if ((import.meta.env.DEV || import.meta.env.VITE_LABS) && p.has('lab')) { const { openLab } = await import('./labs'); const lab = await openLab(p.get('lab')!, engine, p); tick = (dt) => { lab.update(dt, engine.time); engine.update(dt); }; if (window.__v) window.__v.set = (q) => lab.set?.(new URLSearchParams(q)); }
    else { const { startApp } = await import('./game/app'); tick = await startApp(engine, p); }
  })();
  window.__v = { ready, step, engine };
  ready.catch((e) => { window.__v!.error = String(e?.stack ?? e); console.error(e); });
  window.addEventListener('resize', () => engine.resize());
  try { await ready; } catch (e) { if (!manual) await closed(e); throw e; }
  if (manual) return;
  const pacer = new FramePacer(); let bad = 0;
  const loop = (t: number): void => {
    requestAnimationFrame(loop); const dt = Math.min(0.05, pacer.step(t));
    // one bad frame is forgotten; a picture that has stopped for good says so
    try { tick(dt); engine.render(); bad = 0; } catch (e) { if (bad++ < 3) console.error(e); if (bad === 60) void closed(e); }
  };
  requestAnimationFrame(loop);
}
/** Hang up the sign that says what is wrong, and how to try again. Works without a picture, and without a game; main.ts has the last word if even this cannot be loaded. */
async function closed(e: unknown): Promise<void> {
  const root = document.getElementById('ui')!, { UI } = await import('./ui'); let ui = (window.__v?.game as { ui?: InstanceType<typeof UI> } | undefined)?.ui;
  if (!ui) { root.replaceChildren(); ui = new UI(root, document.getElementById('stage')!); await ui.ready; const own = ui, turn = (): void => { own.update(1 / 60); requestAnimationFrame(turn); }; turn(); }   // no game loop to listen to the keys
  ui.fail(ui.webglOk() ? 'crash' : 'webgl', String((e as Error)?.stack ?? e));
}
