/** PLACEHOLDER VFX hub (owned by the VFX agent). Other systems call these; keep the signatures. */
import type { SimEvent } from '@/sim/types';
import type { ViewCtx, ViewSystem } from './types';

export interface BurstOpts { x: number; y: number; z: number; count?: number; color?: string; color2?: string; speed?: number; size?: number; life?: number; gravity?: number; up?: number; spread?: number; kind?: 'dust' | 'spark' | 'smoke' | 'lint' | 'splinter' | 'button' | 'petal' | 'ice' | 'fire' | 'star' | 'splash' }
export class Vfx implements ViewSystem {
  /** camera shake request, 0..1 */
  shake = 0;
  burst(_o: BurstOpts): void { /* particles */ }
  /** expanding ground ring */
  ring(_x: number, _z: number, _r: number, _color: string, _dur?: number): void { /* decal */ }
  /** floating combat text in world space */
  text(_x: number, _y: number, _z: number, _s: string, _color?: string, _size?: number): void { /* sprite */ }
  addShake(a: number): void { this.shake = Math.min(1, this.shake + a); }
  update(ctx: ViewCtx): void { this.shake = Math.max(0, this.shake - ctx.dt * 2); }
  onEvent(_e: SimEvent, _ctx: ViewCtx): void { /* map events to effects */ }
  dispose(): void { /* */ }
}
