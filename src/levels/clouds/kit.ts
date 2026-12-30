/** The part of the building kit this diorama uses, plus the material behind it. */
export * from '@/kit';
export { kitMaterial } from '@/kit/materials';
import { kitMaterial } from '@/kit/materials';
import type * as THREE from 'three';
export const kitSolid = (): THREE.MeshStandardMaterial => kitMaterial('solid');
