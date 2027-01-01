/** Signs of the star script that wake at a certain hour: one mesh of flat strokes for a whole arena, one number for how bright they are. `at` is the middle of a sign, `yaw` the way it faces, `tilt` how far its face leans back. */
import * as THREE from 'three';
import type { V3 } from '@/kit';
import { LAYER, U } from '@/render/shared';
import { GLYPHS } from '@/view/hearth';

export class Signs {
  private pos: number[] = []; private col: number[] = []; private uv: number[] = []; private idx: number[] = []; private c = new THREE.Color(); private m = new THREE.Matrix4(); private v = new THREE.Vector3(); readonly power = { value: 0 };
  /** one sign, `size` tall */
  add(at: V3, yaw: number, tilt: number, sign: number, size: number, color = '#8fe4ff', roll = 0): this {
    this.m.makeRotationFromEuler(new THREE.Euler(-tilt, yaw, roll, 'YXZ')).setPosition(...at); this.c.set(color); const w = size * 0.11, ph = at[0] * 1.7 + at[2] * 0.9; for (const line of GLYPHS[((sign % GLYPHS.length) + GLYPHS.length) % GLYPHS.length]) for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1], [bx, by] = line[i], l = Math.hypot(bx - ax, by - ay) || 1, dx = (bx - ax) / l, dy = (by - ay) / l, k = this.pos.length / 3, e = w * 0.5; for (const [x, y, s, t] of [[ax * size - dx * e, ay * size - dy * e, -1, 0], [ax * size - dx * e, ay * size - dy * e, 1, 0], [bx * size + dx * e, by * size + dy * e, -1, 1], [bx * size + dx * e, by * size + dy * e, 1, 1]]) { this.v.set(x - dy * s * w, y + dx * s * w, 0).applyMatrix4(this.m); this.pos.push(this.v.x, this.v.y, this.v.z); this.col.push(this.c.r, this.c.g, this.c.b); this.uv.push(s, t, ph); } this.idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    } return this;
  }
  build(): THREE.Mesh {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(this.col, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(this.uv, 3)); g.setIndex(this.idx); g.computeBoundingSphere();
    const m = new THREE.ShaderMaterial({ name: 'star-signs', transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uK: this.power, uTime: U.uTime },
      vertexShader: 'attribute vec3 aC, aS; varying vec3 vC, vS; void main(){ vC = aC; vS = aS; gl_Position = projectionMatrix*viewMatrix*vec4(position, 1.0); }',
      fragmentShader: 'uniform float uK, uTime; varying vec3 vC, vS; void main(){ float k = uK*(0.86 + 0.14*sin(uTime*1.3 + vS.z)), d = abs(vS.x), c = smoothstep(0.62, 0.50, d), h = (1.0 - d); gl_FragColor = vec4((vC*1.9 + 0.5)*c*k + vC*h*0.55*k, c*min(1.0, k)); }' });
    const o = new THREE.Mesh(g, m); o.layers.set(LAYER.FX); o.name = 'star-signs'; o.userData.noFit = o.userData.noContact = true; return o;
  }
}
