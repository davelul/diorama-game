import type * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelArt } from '@/levels/types';
import type { StageDef } from '../stages/types';
import type { SwarmEvent, SwarmState } from '../types';

export interface SwarmCtx {
  engine: Engine; stage: StageDef; art: LevelArt; y(x: number, z: number): number;
  state: SwarmState; /** 0..1 between the previous step and this one */ alpha: number; /** the run's clock, interpolated: for ages of hitT, shotT, bornT */ now: number; dt: number; /** whose eyes */ slot: number;
  /** how dark the ground is, 0 a light summer night .. 1 as black as it gets: lanterns, eyes and edges of light follow it */ dark?: number;
  /** centre and half size of what the camera sees on the ground: do nothing for things outside */ seen: { x: number; z: number; hx: number; hz: number };
}
export interface SwarmSystem { update(c: SwarmCtx): void; onEvent?(e: SwarmEvent, c: SwarmCtx): void; /** objects whose materials would otherwise first appear during play */ warm?(): THREE.Object3D[]; dispose?(): void }
export type MakeSystem = (c: SwarmCtx) => SwarmSystem;
