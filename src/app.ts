/** Application shell: boots engine, runs labs, and drives menu ⇄ game. */
import { Engine } from '@/render/engine';
import { QUALITY, type QualityName } from '@/render/quality';

declare global { interface Window { __v?: { ready: Promise<void>; error?: string; step(sec: number, frames?: number): Promise<void>; set?(q: string): void; engine: Engine; game?: unknown } } }

export async function boot(): Promise<void> {
  const p = new URLSearchParams(location.search);
  const manual = p.has('shot');
  const q = QUALITY[(p.get('q') as QualityName) ?? 'high'] ?? QUALITY.high;
  const engine = new Engine(document.getElementById('stage')!, q, { preserve: manual });
  let tick: (dt: number) => void = () => {};
  const step = async (sec: number, frames = 1): Promise<void> => { const n = Math.max(1, Math.round(sec * 30)); for (let i = 0; i < n; i++) { tick(1 / 30); if (i < n - frames) for (const f of engine.preRender) f(engine.renderer, 1 / 30); else engine.render(); } };
  const ready = (async () => {
    if ((import.meta.env.DEV || import.meta.env.VITE_LABS) && p.has('lab')) { const { openLab } = await import('./labs'); const lab = await openLab(p.get('lab')!, engine, p); tick = (dt) => { lab.update(dt, engine.time); engine.update(dt); }; if (window.__v) window.__v.set = (q) => lab.set?.(new URLSearchParams(q)); }
    else { const { startApp } = await import('./game/app'); tick = await startApp(engine, p); }
  })();
  window.__v = { ready, step, engine };
  ready.catch((e) => { window.__v!.error = String(e?.stack ?? e); console.error(e); });
  window.addEventListener('resize', () => engine.resize());
  await ready;
  if (manual) return;
  let last = performance.now();
  const loop = (t: number): void => { requestAnimationFrame(loop); const dt = Math.min(0.05, (t - last) / 1000); last = t; tick(dt); engine.render(); };
  requestAnimationFrame(loop);
}
