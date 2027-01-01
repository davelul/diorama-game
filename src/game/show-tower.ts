/** A tower on a page, alive and at work (Armoury). Empty: the page shows its picture. */
import type { Object3D } from 'three';
import type { Engine } from '@/render/engine';
import type { Branch, TowerId, TowerLevel } from '@/sim/types';

/** CSS pixels on the page. Kept up to date in place while the page scrolls or the window changes. */
export interface ShowRect { left: number; top: number; width: number; height: number }
/** Something that stands in front of the camera of the menus: comes in, moves every frame after the camera has been set (and may set it anew), and goes, taking along all it has put there. */
export interface LivePicture { enter(scene: Object3D, rect: Readonly<ShowRect>): void; frame(dt: number): void; leave(): void }
export interface TowerPicture { tower: TowerId; level: TowerLevel; branch: Branch }

export function showTower(_engine: Engine, _what: TowerPicture): LivePicture { return { enter() { /* nothing yet */ }, frame() { /* nothing yet */ }, leave() { /* nothing to take along */ } }; }
