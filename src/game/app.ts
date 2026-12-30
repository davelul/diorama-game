/** Game entry. For now every URL goes to a quick run; menu/cabinet/lobby flow arrives with the UI. */
import type { Engine } from '@/render/engine';
export async function startApp(engine: Engine, p: URLSearchParams): Promise<(dt: number) => void> {
  const { quickRun } = await import('./quickrun'); return quickRun(engine, p);
}
