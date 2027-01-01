/** The moon court: raked gravel, every furrow one clean brush line. Somebody walked over it this morning. Somebody small. */
import * as THREE from 'three';
import { Rng } from '@/core/rng';
import { box, stone, type Batch } from '@/kit';
import { COURT, COURT_ROCKS, KOGETSU, ground, plots } from './land';
import { STONES, Skin, skin } from './skins';

/** paw prints: from the ferns, between the rocks, home to the veranda */
const PAWS = { a: [10.35, 8.15], b: [14.6, -0.95] } as const;
export function rakedGravel(): THREE.Mesh {
  const R0 = COURT.r, rings = 2, seg = 96, P: number[] = [0, 0, 0], N: number[] = [0, 1, 0], I: number[] = []; for (let r = 1; r <= rings; r++) for (let s = 0; s < seg; s++) { const a = (s / seg) * Math.PI * 2, q = (r / rings) * R0; P.push(Math.sin(a) * q, 0, Math.cos(a) * q); N.push(0, 1, 0); }
  const id = (r: number, s: number): number => (r ? 1 + (r - 1) * seg + (s % seg) : 0); for (let r = 0; r < rings; r++) for (let s = 0; s < seg; s++) { if (r) I.push(id(r, s), id(r + 1, s), id(r + 1, s + 1), id(r, s), id(r + 1, s + 1), id(r, s + 1)); else I.push(0, id(1, s), id(1, s + 1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  const st: THREE.Vector4[] = [...COURT_ROCKS.map(([x, z, r]) => new THREE.Vector4(x, z, r * 0.92, 0)), new THREE.Vector4(KOGETSU.x, KOGETSU.z, KOGETSU.r, 0)]; for (const p of plots) if (p.kind === 'std' && Math.hypot(p.x - COURT.x, p.z - COURT.z) < R0) st.push(new THREE.Vector4(p.x, p.z, 1.5, 1));
  const mat = skin(Skin.Gravel, { uSt: { value: [...st, ...Array.from({ length: STONES - st.length }, () => new THREE.Vector4(999, 999, 0, 0))] }, uCo: { value: new THREE.Vector4(COURT.x, COURT.z, R0, 0.46) }, uPaw: { value: new THREE.Vector4(PAWS.a[0], PAWS.a[1], PAWS.b[0], PAWS.b[1]) } });
  /* one of itself, so that it is painted by the same program as the fish and the petals */ const m = new THREE.InstancedMesh(g, mat, 1); m.setMatrixAt(0, new THREE.Matrix4()); m.position.set(COURT.x, COURT.y + 0.022, COURT.z); m.receiveShadow = true; m.name = 'raked'; return m;
}
/** the kerb: long curved granite, and a gutter of dark river pebbles outside it */
export function kerb(b: Batch): void {
  const R = b.rng, n = 24, r = COURT.r + 0.13; for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI * 2, L = (2 * Math.PI * r) / n - 0.025; b.add(box(L, 0.3, 0.2, { bevel: 0.028, wobble: 0.01, rng: R }).warp((p) => { const q = p[0] / r, d = r - p[2] * -1; p[0] = Math.sin(q) * d; p[2] = Math.cos(q) * d - r; }), 'granite', { at: [COURT.x + Math.sin(a) * r, COURT.y - 0.055, COURT.z + Math.cos(a) * r], rot: a, color: R.next() < 0.3 ? '#9f9da2' : '#b8b5b9', top: 'moss', topAmount: 0.18 }); }
  const spots = Array.from({ length: 120 }, (_, i) => { const a = (i / 120) * Math.PI * 2 + R.range(-0.012, 0.012), d = COURT.r + R.range(0.36, 0.56), s = R.range(1.5, 2.3); const px = COURT.x + Math.sin(a) * d, pz = COURT.z + Math.cos(a) * d; return { at: [px, COURT.y, pz] as [number, number, number], rot: [R.range(-0.2, 0.2), R.next() * 6, R.range(-0.2, 0.2)] as [number, number, number], scale: [s, s * 0.8, s * R.range(0.7, 1)] as [number, number, number] }; }).filter((p) => ground(p.at[0], p.at[2]) < COURT.y + 0.04); /* where the lawn has climbed over the gutter only shards of them would show */
  for (const [k, c] of (['#6f7c98', '#8590aa', '#5c6888'] as const).entries()) for (const p of spots.filter((_, i) => i % 3 === k)) b.add(stone(0.17, 0.12, 0.15, { rng: new Rng('peb' + k), round: 1, detail: 1 }), 'stone', { ...p, color: c }); // into the one big mesh: as instances they alone would cost a shader
}
