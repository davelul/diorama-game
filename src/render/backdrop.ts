/**
 * Where the diorama stands: on a light painted wooden desk in a bay of tall windows. The sun falls through the panes and lies on the boards as slanted patches, turning with the day;
 * behind the glass is the painted sky (painted.ts). Curtains, a shelf of books, a lamp, a plant: a few calm shapes, a little softer than the diorama, so they never compete.
 * All analytic: one plane for the desk, one sphere for the room (rays against a box, so the room has true parallax). No textures but the cloud strip, no shadow map of its own.
 */
import * as THREE from 'three';
import { U } from './shared';
import type { AirState } from './atmo';
import { CEL_GLSL, CEL_UNIFORMS, EXPOSURE } from './cel';
import { PAINTED_SKY_GLSL, PAINTED_SKY_UNIFORMS, bakePuffs, syncPainted } from './painted';

const VERT = /* glsl */`varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
/** window: panes in the plane (u, v), v from the sill up. x = 1 on glass, y = which tone of the frame, z = curtain, w = its fold */
const ROOM = /* glsl */`
uniform vec3 uRoom, uRoomLow, uFrame, uLampCol; uniform float uTable, uNight, uLampI;
const vec3 HALF = vec3(168.0, 0.0, 132.0);   // half extents of the bay; the desk reaches the sills
float bar(float x, float c, float h, float w){ return smoothstep(h + w, h - w, abs(x - c)); }
vec3 wallTone(float v, vec3 n){ return mix(uRoomLow, uRoom, smoothstep(0.0, 120.0, v)) * (0.86 + 0.14 * n.z); }
vec3 windowWall(vec2 p, vec3 d, vec3 n, float span){
  float u = p.x, v = p.y, w = max(max(fwidth(u), fwidth(v)) * 0.8, 0.32), a = abs(u);
  vec3 c = wallTone(v, n);
  float open_ = smoothstep(span + w, span - w, a) * smoothstep(7.0 - w, 7.0 + w, v) * smoothstep(158.0 + w, 158.0 - w, v);
  if (open_ > 0.001) {
    vec3 g = paintedSky(d); { float q = u + v * 0.6, id = floor(q / 208.0), f = q - id * 208.0; g += uCelGlint * 0.035 * (smoothstep(60.0, 61.0, f) - smoothstep(74.0, 75.0, f) + smoothstep(78.0, 78.8, f) - smoothstep(81.0, 81.8, f)); }   // a breath of reflection on the pane
    float pane = 52.0, x = mod(u + pane * 0.5, pane) - pane * 0.5;   // posts, crossbars
    float post = bar(x, 0.0, 1.7, w), cross_ = max(bar(v, 62.0, 1.3, w), bar(v, 112.0, 1.3, w)), edge = max(smoothstep(span - 4.5 - w, span - 4.5 + w, a), max(smoothstep(11.0 + w, 11.0 - w, v), smoothstep(153.5 - w, 153.5 + w, v)));
    float f = max(max(post, cross_), edge), lightSide = max(max(bar(x, -1.1, 0.6, w), max(bar(v, 62.9, 0.4, w), bar(v, 112.9, 0.4, w))), bar(v, 10.2, 0.8, w));
    g = mix(g, uFrame * mix(0.72, 1.0, lightSide), f); c = mix(c, g, open_);
  }
  // the sill and the lining round the opening
  float lin = smoothstep(span + 8.0 + w, span + 8.0 - w, a) * smoothstep(166.0 + w, 166.0 - w, v) * (1.0 - open_) * smoothstep(2.0 - w, 2.0 + w, v); c = mix(c, uFrame * mix(0.80, 1.05, smoothstep(6.0, 6.6, v) * smoothstep(8.0, 7.4, v)), lin);
  // curtains, drawn to the sides, thin enough for the light to come through
  float cu = a - (span - 26.0) - 5.0 * sin(v * 0.022 + 0.8) - 7.0 * smoothstep(40.0, 0.0, abs(v - 46.0)), on = smoothstep(-w, w, cu) * smoothstep(span + 24.0 + w, span + 24.0 - w, a);
  if (on > 0.001) { float fold = sin(a * 0.62 + 0.5 * sin(v * 0.03) + 0.9 * sin(a * 0.21)), fw = max(fwidth(a) * 0.62, 0.12); vec3 k = mix(uRoom * vec3(1.02, 0.99, 0.97), uFrame * 1.08, smoothstep(-0.15 - fw, -0.15 + fw, fold)); c = mix(c, k, on * mix(0.80, 0.97, smoothstep(0.55 - fw, 0.55 + fw, fold))); }
  return c;
}
vec3 shelfWall(vec2 p, vec3 n){
  float u = p.x, v = p.y, w = max(max(fwidth(u), fwidth(v)) * 0.8, 0.5); vec3 c = wallTone(v, n);
  // a shelf of books and jars, drawn as flat upright shapes
  for (int k = 0; k < 2; k++) { float y0 = 58.0 + 46.0 * float(k), q = v - y0, in_ = smoothstep(96.0 + w, 96.0 - w, abs(u)); if (abs(q) > 44.0) continue;
    float i = floor(u / 7.0), f = u - (i + 0.5) * 7.0, h = pkHash(vec2(i, float(k) + 3.0)), hh = 15.0 + 13.0 * h, gap = step(0.24, pkHash(vec2(floor(i / 4.0), float(k) + 9.0)));
    vec3 bk = mix(uRoom, mix(vec3(0.72, 0.42, 0.40), mix(vec3(0.36, 0.52, 0.66), vec3(0.80, 0.70, 0.46), step(0.66, h)), step(0.33, h)) * dot(uRoom, vec3(0.4)) * 1.6, 0.42) * (0.86 + 0.2 * fract(h * 17.0));
    c = mix(c, bk, in_ * gap * smoothstep(3.1 + w, 3.1 - w, abs(f)) * smoothstep(-w, w, q) * smoothstep(hh + w, hh - w, q)); c = mix(c, uFrame * 0.86, in_ * bar(q, -1.6, 1.6, w)); }
  // a picture, and the lamp that is lit in the evening
  return c;
}
vec3 room(vec3 o, vec3 d){
  o = vec3(clamp(o.x, -HALF.x + 2.0, HALF.x - 2.0), max(o.y - uTable, 0.5), clamp(o.z, -HALF.z + 2.0, HALF.z + 60.0));
  vec3 inv = 1.0 / (abs(d) + 1e-5) ; float tx = (HALF.x - sign(d.x) * o.x) * inv.x, tz = ((d.z > 0.0 ? HALF.z + 70.0 : HALF.z) - sign(d.z) * o.z) * inv.z, ty = d.y > 0.0 ? (205.0 - o.y) * inv.y : 1e5; vec3 c;
  if (ty < min(tx, tz)) c = uRoom * 1.04;                                                 // ceiling
  else if (tz < tx) { vec3 p = o + d * tz; c = d.z < 0.0 ? windowWall(p.xy, d, vec3(0.0, 0.0, 1.0), 146.0) : shelfWall(p.xy, vec3(0.0, 0.0, -0.4)); }
  else { vec3 p = o + d * tx; c = d.x < 0.0 ? windowWall(vec2(p.z + 14.0, p.y), d, vec3(1.0, 0.0, 0.3), 104.0) : shelfWall(vec2(p.z, p.y), vec3(-1.0, 0.0, 0.2)); }
  // the lamp in the corner of the room: a warm pool that wakes with the night
  float l = dot(d, normalize(vec3(0.93, 0.10, -0.28))); c += uLampCol * uLampI * (0.10 * smoothstep(0.72, 0.99, l) + 0.10 * smoothstep(0.93, 0.95, l));
  return c;
}`;

export class Backdrop {
  readonly group = new THREE.Group();
  private u: Record<string, THREE.IUniform>; private puffs: THREE.WebGLRenderTarget | null = null; private baked = false;
  private S = new THREE.Color(); private B = new THREE.Color();
  constructor() {
    const v3 = (r: number, g: number, b: number): THREE.IUniform => ({ value: new THREE.Color(r, g, b) });
    const u = this.u = {
      ...CEL_UNIFORMS, ...PAINTED_SKY_UNIFORMS, uRoom: v3(1, 1, 1), uRoomLow: v3(1, 1, 1), uFrame: v3(1, 1, 1), uLampCol: v3(1, 0.62, 0.32), uLampI: { value: 0 }, uTable: { value: -6 }, uNight: U.uNight,
      uFoot: { value: new THREE.Vector4(30, 26, 3, 0) }, uH: { value: new THREE.Vector2(6, 14) }, uWood: v3(0.62, 0.45, 0.28), uFill: { value: 0.3 }, uCamPos: U.uCamPos, tShadowLo: U.tShadowLo, uShadowMat: U.uShadowMat, uShadowInfo: U.uShadowInfo,
    };
    const roomMat = new THREE.ShaderMaterial({ name: 'room', uniforms: u, vertexShader: VERT, side: THREE.BackSide, depthWrite: false, toneMapped: false, fragmentShader: `precision highp float; varying vec3 vW; uniform vec3 uCamPos; uniform float uTime; uniform sampler2D tNoise; ${CEL_GLSL}${PAINTED_SKY_GLSL}${ROOM} void main(){ gl_FragColor = vec4(max(room(uCamPos, normalize(vW - uCamPos)), vec3(0.0)), 1.0); }` });
    const deskMat = new THREE.ShaderMaterial({ name: 'desk', uniforms: u, vertexShader: VERT, toneMapped: false, fragmentShader: /* glsl */`precision highp float; varying vec3 vW; ${CEL_GLSL}
      uniform vec4 uFoot, uShadowInfo; uniform vec2 uH; uniform vec3 uWood, uCamPos, uLampCol; uniform sampler2D tNoise, tShadowLo; uniform mat4 uShadowMat; uniform float uFill, uNight, uLampI;
      float foot(vec2 p){ vec2 q = abs(p) - uFoot.xy + uFoot.z; return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - uFoot.z; }
      float hash(float x){ return fract(sin(x * 91.7) * 4375.5); }
      // the real silhouette of everything on the board falls onto the desk as well: same map, but the light may travel on past its far end
      float fallen(vec3 p){ vec3 c = (uShadowMat * vec4(p, 1.0)).xyz; if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0) return 1.0;
        float z = min(c.z, 0.9995) - 0.15 / uShadowInfo.y, s = 0.0, n = 0.0; vec2 f = c.xy / uShadowInfo.x, b = floor(f), r = f - b - 0.5;
        for (int i = 0; i < 9; i++) { vec2 o = vec2(i % 3, i / 3) - 1.0, k = max(vec2(0.0), 1.5 - abs(o - r)); float q = k.x * k.y; s += q * step(z, textureLod(tShadowLo, (b + o + 0.5) * uShadowInfo.x, 0.0).g * 0.5 + 0.5); n += q; } return s / n; }
      void main(){
        vec2 p = vW.xz; float d = foot(p), px = fwidth(p.x) + fwidth(p.y);
        // boards: wide, painted, each its own shade of the same pale wood; a few long confident strokes of grain that end before they could shimmer
        float bz = p.y / 23.0 + 0.31, id = floor(bz), jt = 0.5 - abs(fract(bz) - 0.5); float sh = hash(id + 3.0);
        vec2 gp = vec2(p.x * 0.0045 + id * 0.37, p.y * 0.030 + 0.02 * sin(p.x * 0.05 + id)); float g1 = texture2D(tNoise, gp).r, g2 = texture2D(tNoise, vec2(gp.x * 2.2 + 0.4, p.y * 0.085)).g, fade = smoothstep(1.4, 0.35, px), w = max(fwidth(g1), 0.012), w2 = max(fwidth(g2), 0.02);
        vec3 alb = uWood * (0.94 + 0.11 * sh); alb *= 1.0 - 0.075 * smoothstep(0.53 - w, 0.53 + w, g1); alb = mix(alb, celDeep(alb) * 0.90, 0.75 * fade * smoothstep(0.66 - w2, 0.66 + w2, g2)); alb *= 1.0 + 0.06 * fade * smoothstep(0.32 + w2, 0.32 - w2, g2);
        float j = jt * 23.0; alb *= 1.0 - 0.34 * smoothstep(0.16 + px * 0.6, 0.02, j) * mix(0.5, 1.0, fade) + 0.07 * smoothstep(0.75, 0.55, abs(j - 0.35) + 0.45) * fade;
        // window light: three tall panes thrown along the sun, with the bars between them. The diorama stands in the middle of it
        vec2 s = normalize(uCelDir.xz + vec2(1e-4, 0.0)), q = vec2(dot(p, vec2(-s.y, s.x)), dot(p, s)); q.x += q.y * 0.10; float e = 0.9 + 0.012 * length(p) + px * 0.5;
        float pane = 46.0, x = abs(mod(q.x + pane * 0.5, pane) - pane * 0.5);
        float lit = smoothstep(69.0 + e, 69.0 - e, abs(q.x)) * smoothstep(1.6 - e, 1.6 + e, pane * 0.5 - x) * smoothstep(96.0 + e, 96.0 - e, abs(q.y + 6.0)) * smoothstep(1.4 - e, 1.4 + e, abs(q.y - 52.0)) * smoothstep(1.4 - e, 1.4 + e, abs(q.y + 58.0));
        lit = min(lit, smoothstep(0.34, 0.60, fallen(vW)));
        vec3 key = mix(vec3(dot(uCelKey, vec3(0.2126, 0.7152, 0.0722))), uCelKey, 0.55), sc = celShade(alb, 1.0), c = mix(mix(sc, alb * key, uFill), alb * key, lit);   // the wood is warm already: an evening sun must not turn it salmon
        // where it touches the wood: one soft painted band
        c = mix(c, sc * 0.62, 0.80 * smoothstep(1.7, 0.2, d) + 0.22 * smoothstep(uH.x * 1.1, 0.0, d) * (1.0 - lit));
        // evening: the lamp of the room lies over the right end of the desk
        c += alb * uLampCol * uLampI * 0.42 * smoothstep(1.0, 0.05, length((p - vec2(128.0, -30.0)) / vec2(120.0, 95.0)));
        // satin: a pale streak of the window toward the light, broken by nothing
        vec3 V = normalize(uCamPos - vW); float fr = pow(1.0 - clamp(V.y, 0.0, 1.0), 4.0); c = mix(c, uCelSky, 0.32 * fr);
        gl_FragColor = vec4(max(c, vec3(0.0)), 1.0);
      }` });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(330, 32, 20), roomMat), table = new THREE.Mesh(new THREE.PlaneGeometry(336, 334).rotateX(-Math.PI / 2).translate(0, 0, 35), deskMat);
    dome.renderOrder = 1001; table.renderOrder = 1000; dome.frustumCulled = table.frustumCulled = false; table.name = 'shelf'; dome.name = 'room';
    this.group.add(table, dome); this.group.userData.backdrop = true; this.group.name = 'backdrop';
  }
  /** hx/hz half extents, corner radius (hx = circle), y of the desk, height of the plinth top above it, height of the scenery above that */
  setFootprint(hx: number, hz: number, corner: number, y: number, plinth: number, tall: number): void {
    this.u.uFoot.value.set(hx, hz, Math.min(corner, hx, hz), 0); this.u.uH.value.set(Math.max(0.5, plinth), Math.max(1, tall)); this.u.uTable.value = y; this.group.children[0].position.y = y; this.group.updateMatrixWorld(true);
  }
  /** 1 = a moon outside the window at night. The engine sets 0 when something in the level is named 'moon' */
  set moon(v: number) { PAINTED_SKY_UNIFORMS.uPkMoon.value = v; }
  /** the cloud strip is lost with the graphics context */
  rebake(): void { this.baked = false; }
  sync(r: THREE.WebGLRenderer, a: AirState): void {
    if (!this.baked) { this.baked = true; this.puffs?.dispose(); this.puffs = bakePuffs(r); PAINTED_SKY_UNIFORMS.tPuff.value = this.puffs.texture; }
    syncPainted(a); const u = this.u, X = Math.max(0.05, a.exposure * EXPOSURE), K = CEL_UNIFORMS.uCelKey.value, D = CEL_UNIFORMS.uCelShade.value, n = a.night;
    // the room is lit by the sky and by what the desk throws back: pale, between light and shade
    const mix = (o: THREE.IUniform, cr: number, cg: number, cb: number, k: number): void => { const c = o.value as THREE.Color; k *= 1 - 0.75 * n; c.setRGB(cr * (D.r * (1 - k) + K.r * k), cg * (D.g * (1 - k) + K.g * k), cb * (D.b * (1 - k) + K.b * k)); };
    mix(u.uRoom, 0.84, 0.82, 0.78, 0.38); mix(u.uRoomLow, 0.78, 0.74, 0.70, 0.22); mix(u.uFrame, 0.95, 0.93, 0.90, 0.52); for (const c of [u.uRoom, u.uRoomLow, u.uFrame]) (c.value as THREE.Color).multiplyScalar(1 - 0.30 * n);   // by night the diorama is the lamp of the room
    // honey-coloured wood, a trace of the level's own backdrop hue in it
    this.B.copy(a.backLow); const m = Math.max(this.B.r, this.B.g, this.B.b, 1e-3); this.S.setRGB(0.70, 0.52, 0.335); this.S.r *= 0.93 + (0.07 * this.B.r) / m; this.S.g *= 0.93 + (0.07 * this.B.g) / m; this.S.b *= 0.93 + (0.07 * this.B.b) / m; u.uWood.value.copy(this.S);
    u.uFill.value = 0.20 + 0.06 * n; u.uLampI.value = Math.max(0, Math.min(1, (n - 0.15) / 0.5)) / X;
  }
  dispose(): void { this.puffs?.dispose(); for (const c of this.group.children) { const m = c as THREE.Mesh; m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }
}
