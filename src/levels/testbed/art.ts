import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { patchMaterial } from '@/render/patch';
import { DEFAULT_ATMO } from '@/render/engine';
import { LAYER } from '@/render/shared';

export const buildArt: ArtBuilder = ({ def }) => {
  const g = new THREE.Group();
  const geo = new THREE.PlaneGeometry(60, 52, 200, 180).rotateX(-Math.PI / 2);
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, def.height(p.getX(i), p.getZ(i))); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, patchMaterial(new THREE.MeshStandardMaterial({ color: '#7f9a55', roughness: 0.9 }))); m.receiveShadow = m.castShadow = true; g.add(m);
  const w = new THREE.Mesh(new THREE.PlaneGeometry(60, 52).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#3f8fa8', transparent: true, opacity: 0.7, roughness: 0.1 })); w.position.y = def.waterY!; w.layers.set(LAYER.REFRACT); g.add(w);
  const day = DEFAULT_ATMO;
  return { group: g, atmosphere: [day, { ...day, t: 0.5, sunAz: 100, sunEl: 12, sunColor: '#ff9a52', sunI: 3, skyMid: '#f1b58a' }, { ...day, t: 0.75, sunAz: -60, sunEl: 40, sunColor: '#8fb0ff', sunI: 0.9, skyTop: '#0b1430', skyMid: '#22345c', skyLow: '#2f3b58', skyI: 0.5, night: 1, back: { top: '#0a0c14', low: '#141a28' } }, { ...day, t: 1 }] };
};
