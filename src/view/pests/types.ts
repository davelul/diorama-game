import type * as THREE from 'three';
import type { Path } from '@/sim/path';
import type { EnemyAct, EnemyId } from '@/sim/types';
import type { Rig } from './rig';

/** Eased, view-side state of one pest. Models read it and write bones; nothing here goes back to the sim. */
export class PestView {
  id = 0; type: EnemyId = 'beetle'; model!: PestModel; seen = 0;
  /** per-individual random 0..1 */ seed = 0;
  x = 0; y = 0; z = 0; yaw = 0; pitch = 0; roll = 0; alt = 0; scale = 1;
  /** own clock: stops when frozen, slows when asleep */ clock = 0; dt = 0;
  /** distance walked (interpolated) */ walk = 0; speed = 0; /** 0..1 how much it is moving */ run = 0; /** smoothed turn rate, rad/s */ turn = 0;
  // status blends 0..1
  hit = 0; burn = 0; poison = 0; frost = 0; sleep = 0; stun = 0; shield = 0; elite = 0; stitch = 0; brittle = 0; confuse = 0; attack = 0; curl = 0; burrow = 0; heal = 0; slow = 0;
  act: EnemyAct = ''; /** eased weight of the current act */ actW = 0; /** 0..1 progress */ actP = 0; hp = 1;
  /** seconds since birth / death (-1 = alive) */ age = 0; death = -1; stage = 0; deathDir = 1;
  dissolve = 0; glow = 0; /** trailing health for the bar */ lag = 1;
  /** fur / antenna inertia, world space */ swX = 0; swY = 0; swZ = 0; vx = 0; vy = 0; vz = 0; lx = 0; ly = 0; lz = 0;
  /** road under it, for long bodies */ road: Path | null = null; s = 0; lane = 0;
  /** model scratch (springs, trails, planted feet) */ mem: Float32Array | null = null;
  fresh = true;
}
export interface PoseEnv { ground(x: number, z: number): number; time: number }
export interface PestModel {
  type: EnemyId; bones: number;
  body: THREE.BufferGeometry; fur?: THREE.BufferGeometry; wing?: THREE.BufferGeometry;
  /** Write every bone. `r` is positioned at the instance's bone 0. */
  pose(r: Rig, v: PestView, env: PoseEnv): void;
  /** health bar height above ground (or body when flying) */ top: number;
  /** contact shadow half extents x,z */ foot: [number, number];
  /** seconds from 'die' to gone */ dieDur: number;
  /** death particles */ dust: string; dust2: string;
  /** half length, for slope sampling */ half: number;
  flying?: boolean;
  /** long bodies: x,y,z,yaw per piece in world space, for contact shadows and dust */ blobs?(v: PestView): Float32Array | null;
}
