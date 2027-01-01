/** Everything that flies: a small solid thing, and one hard streak behind it that says where it came from. Ours are warm or in their weapon's colour; theirs all speak one language: dark heart, red-orange rim, a mark on the ground. */
import * as THREE from 'three';
import { col } from '@/view/fx/common';
import { P } from './palette';
import { lookQ, mulQ, yawQ, Q } from '@/view/fx/solids';
import type { Shot, ShotKind } from '../../types';
import type { MakeSystem } from '../types';
import { FK, FO } from './flats';
import { TAU, WHITE, kitOf } from './kit';
import { PK } from './paint';
import { SB, ST } from './shapes';

/** [streak half width, seconds of flight in it, light, dark, the same when evolved, how white the heart] */
type Tail = readonly [number, number, string, string, string, string, number];
const TAIL: Partial<Record<string, Tail>> = {
  arrow: [0.075, 0.075, '#f0ffdc', '#a4d86a', '#a8ffd2', '#6a5cff', 0.9], splitarrow: [0.06, 0.07, '#a8ffd2', '#6ae0b0', '#a8ffd2', '#8a5cff', 0.7], ink: [0.17, 0.11, '#8f7cff', '#2b2350', '#b9a7ff', '#3a2c78', 0.25], matches: [0.12, 0.11, '#ffe6a8', '#ffb43c', '#fff6c8', '#ffc21a', 0.5],
  needle: [0.055, 0.2, '#fff3c4', '#f2b83c', '#fff6d8', '#ffc93c', 0.5], ball: [0.07, 0.1, '#ffffff', '#a8d8ff', '#ffffff', '#8fccff', 0.9], soldierball: [0.04, 0.06, '#f4ffe4', '#b4dc84', '#f4ffe4', '#b4dc84', 0.8], bead: [0.045, 0.05, '#fff0b8', '#e8b84a', '#fff0b8', '#ffd045', 0.4],
  pin: [0.045, 0.06, '#e4f4cc', '#6f9a4a', '#f2ffd8', '#8fc05a', 0.5], plane: [0.045, 0.16, '#ffffff', '#8fb0ff', '#ffffff', '#ffd9a0', 0.8], crane: [0.05, 0.15, '#ffffff', '#b8c8ff', '#fffbe8', '#ffd98a', 0.8], button: [0.05, 0.06, '#fff0b0', '#f0c04a', '#fff0b0', '#ffc43c', 0.5], marble: [0.16, 0.07, '#ffffff', '#a8c4f8', '#fffbe8', '#ffe2a0', 0.3],
  knife: [0.05, 0.12, '#d8ccff', '#8f7bd6', '#e8e0ff', '#8f7bd6', 0.35],
};
/** sky pearls: clear, each with a breath of its own colour */ const PEARLS = ['#cfe0ff', '#dcd4ff', '#c8f0f0', '#f4dcec', '#d8ecff'];
const SPITS: Partial<Record<ShotKind, [string, string]>> = { spit: ['#ff5a1e', '#3a5a10'], web: ['#ff5a1e', '#6a5a78'], sting: ['#ff4018', '#2a0a10'], spore: ['#ff6a1e', '#5a7a18'] };
const RED = col('#ff4320'), DEEP = col('#141a5c'), BOLT = col('#bfe4ff'), BOLT2 = col('#5a9cff'), SILVER = col('#e6ecff'), MOON = col('#fff3d0'), WIND = col('#bdeee6'), HUB = col('#6fc7c0'), PALE = col('#dffcf6'), SUN = col('#ffd45a'), CLOUD = col('#dfe6f6'), STORM = col('#aab4d8');
/** how high a falling star is a second before it lands, and how far behind the picture */ const SKY = 17, BEHIND = 8;
/** where something has been: the last quarter of a second, oldest first */
interface Path { n: number; p: Float32Array; t: number; seen: number; vx: number; vz: number; owner: number; x: number; z: number }
const PAST = 8;

export const shots: MakeSystem = (c0) => {
  const kit = kitOf(c0)!, { core, small, things, flats, top, over } = kit; let marks = 0, drops = 0;
  const right = { x: 1, y: 0, z: 0 }, up = { x: 0, y: 1, z: 0 };
  const AT = { x: 0, y: 0, z: 0, k: 1 }; /** the solid of the shot at hand, turned as Q says */
  const put = (shape: number, k0: number, c1: THREE.Color = WHITE, c2: THREE.Color = c1, glow = 1): void => { const k = k0 * AT.k; small.push(shape, AT.x, AT.y, AT.z, Q.x, Q.y, Q.z, Q.w, k, k, k, c1, c2, glow); };
  const shadow = (x: number, z: number, r: number, h: number): void => { if (drops++ < 50) kit.under.push(PK.SHADE, x, core.ground.y(x, z), z, r, WHITE, WHITE, 0.42 / (1 + h * 0.1)); };
  /** a tapered streak whose head is at (x, y, z), turned to the viewer */
  const tail = (x: number, y: number, z: number, dx: number, dy: number, dz: number, L: number, w: number, c1: THREE.Color, c2: THREE.Color, white: number, a: number): void => {
    const u = dx * right.x + dy * right.y + dz * right.z, v = dx * up.x + dy * up.y + dz * up.z, p = Math.sqrt(u * u + v * v); if (p * L < 0.05) return; flats.push(FK.STREAK, FO.FACING, x - dx * L * 0.5, y - dy * L * 0.5, z - dz * L * 0.5, Math.atan2(u, v), w, p * L * 0.5, c1, c2, a, 0, 0, white);
  };
  /** wings are bent by what the first colour says (Lit) */ const beat = new THREE.Color(), face = new THREE.Quaternion(); let frame = 0;
  const paths = new Map<number, Path>(), spare: Path[] = [];
  function past(s: Shot, x: number, z: number, now: number): Path {
    let p = paths.get(s.id); if (!p) { p = spare.pop() ?? { n: 0, p: new Float32Array(PAST * 2), t: 0, seen: 0, vx: 0, vz: 0, owner: 0, x: 0, z: 0 }; p.n = 0; p.t = -9; p.vx = p.vz = 0; p.owner = s.owner; paths.set(s.id, p); } p.seen = frame; p.x = x; p.z = z;
    if (now - p.t > 0.035 || now < p.t) { p.t = now; if (p.n === PAST) p.p.copyWithin(0, 2); else p.n++; p.p[p.n * 2 - 2] = x; p.p[p.n * 2 - 1] = z; } return p;
  }
  /** two thin threads of lightning along the way it came */
  function threads(p: Path, x: number, y: number, z: number, now: number, q: number): void {
    for (let k = -1; k < 2; k += 2) { let ax = x, az = z; for (let i = p.n - 1; i >= 0; i--) { const bx0 = p.p[i * 2], bz0 = p.p[i * 2 + 1], dx = ax - bx0, dz = az - bz0, l = Math.sqrt(dx * dx + dz * dz); if (l < 0.12) continue; const off = k * 0.16 + 0.2 * Math.sin(i * 7.3 + k * 2 + Math.floor(now * 24) * 1.7), bx = bx0 - dz / l * off, bz = bz0 + dx / l * off, ex = ax - bx, ez = az - bz, L = Math.sqrt(ex * ex + ez * ez), a = (i + 1) / (p.n + 1); flats.push(FK.STREAK, FO.LYING, (ax + bx) / 2, y, (az + bz) / 2, Math.atan2(ex, ez), 0.05 + 0.03 * a, L * 0.56, BOLT, BOLT2, q * a, 0, 0, 0.9); ax = bx; az = bz; } }
  }
  return {
    update(c) {
      frame++; face.copy(c.engine.camera.quaternion); const A = c.alpha, now = c.now, e = c.engine.camera.matrixWorld.elements; right.x = e[0]; right.y = e[1]; right.z = e[2]; up.x = e[4]; up.y = e[5]; up.z = e[6]; marks = drops = 0;
      for (const s of c.state.shots) {
        const x = s.px + (s.x - s.px) * A, z = s.pz + (s.z - s.pz) * A; if (s.kind === 'shell') { star(s, now); continue; } if (!kit.near(x, z, s.kind === 'iron' ? 7 : 1.5 + s.r)) continue;
        const g = kit.y(x, z), h = Math.max(0.06, s.ph + (s.h - s.ph) * A), y = g + h, age = Math.max(0, now - s.bornT); let vx = s.x - s.px, vy = s.h - s.ph, vz = s.z - s.pz; const l = Math.sqrt(vx * vx + vy * vy + vz * vz), flat = Math.sqrt(vx * vx + vz * vz); if (l > 0.004) { vx /= l; vy /= l; vz /= l; } else { vx = Math.sin(s.dir); vy = 0; vz = Math.cos(s.dir); }
        const q = kit.loud(s.owner), seed = (s.id * 0.618) % 1, sp = l > 0.004 ? l * 30 : s.speed, t = TAIL[s.kind]; if (s.owner < 0) { theirs(s, x, y, z, g, vx, vy, vz, age, seed); continue; }
        if (t) tail(x, y, z, vx, vy, vz, Math.min(4.2, Math.min(sp * t[1], sp * age)) * (s.crit ? 1.25 : 1), t[0] * (s.crit ? 1.5 : 1) * (s.kind === 'marble' ? Math.max(1, s.r / 0.45) : 1), s.crit ? col('#ffe27a') : col(s.evolved ? t[4] : t[2]), s.crit ? col('#ffc21a') : col(s.evolved ? t[5] : t[3]), t[6], q * 0.95);
        const room = kit.room(x, z); AT.x = x; AT.y = y; AT.z = z; AT.k = room;
        switch (s.kind as string) { // as a string: some of these the types may not know yet
          case 'arrow': lookQ(vx, vy, vz); put(s.evolved ? SB.LONGARROW : SB.ARROW, s.evolved ? 1 : 1.25, col(s.evolved ? '#8affc8' : '#8fce5c'), s.evolved ? col('#9a7cff') : col('#d9f0c2')); break;
          case 'splitarrow': lookQ(vx, vy, vz); put(SB.SPLIT, 0.85, col('#a8ffd2'), col('#9a7cff')); break;
          case 'wave': { const k = s.evolved ? 1.15 : 1, w = Math.max(0.9, s.r) * 1.35 * k, out = Math.min(1, age * 9) * Math.min(1, Math.max(0, (s.life - age) * 6)); flats.push(FK.CRESCENT, FO.LYING, x, g + 0.55, z, Math.atan2(vx, vz), w * (0.7 + 0.3 * out), w * 0.85, col('#fff0a0'), col('#ffc21a'), q * out, 0, seed, 1); break; }
          case 'ink': { const b = 1 + 0.12 * Math.sin(now * 19 + seed * 9); lookQ(vx, vy, vz); small.push(SB.INK, x, y, z, Q.x, Q.y, Q.z, Q.w, 1.05 / b, 1.05 / b, 1.1 * b, WHITE, WHITE, 1); if (Math.random() < c.dt * 9) core.sprites.emit(P.drop, x, y, z, -vx, 0.4, -vz, 1.1, col('#4a3a96'), col('#b9a7ff')); break; }
          case 'matches': shadow(x, z, 0.36, h); lookQ(vx, 0, vz, age * 7); mulQ(Q.x, Q.y, Q.z, Q.w, Math.sin(age * 3.1), 0, 0, Math.cos(age * 3.1)); put(SB.MATCHES, 1.15, WHITE, WHITE, 1); if (Math.random() < c.dt * 14 * (1 - 0.6 * kit.busy)) core.sprites.emit(P.flame, x, y - 0.1, z, 0, 0.3, 0, 0.8, null, null, 0, 0.6); break;
          case 'needle': lookQ(vx, vy, vz); put(SB.NEEDLE, 1.15, WHITE); break;
          case 'ball': lookQ(vx, vy, vz, age * 11); mulQ(Q.x, Q.y, Q.z, Q.w, Math.sin(age * 5), 0, 0, Math.cos(age * 5)); put(SB.BALL, 0.34); break;
          case 'soldierball': lookQ(vx, vy, vz); put(SB.ARROW, 0.72, col('#6aa0e8'), col('#dfeaff')); break; // the small knights carry bows
          case 'bead': shadow(x, z, 0.2, h); Q.x = face.x; Q.y = face.y; Q.z = face.z; Q.w = face.w; mulQ(Q.x, Q.y, Q.z, Q.w, 0, 0, Math.sin(age * 5 + seed * 3), Math.cos(age * 5 + seed * 3)); put(SB.BEAD, 0.26, col('#fff0b8'), WHITE); break;
          case 'pin': lookQ(vx, vy, vz); put(SB.PIN, 1, WHITE); break;
          case 'top': { const k = Math.max(0.8, s.r * 2.1) * room, lean = 0.14 + 0.06 * Math.sin(age * 5); lookQ(vx * lean, 1, vz * lean); mulQ(Q.x, Q.y, Q.z, Q.w, Math.sin(Math.PI / 4), 0, 0, Math.cos(Math.PI / 4)); mulQ(Q.x, Q.y, Q.z, Q.w, 0, -Math.sin(age * 7), 0, Math.cos(age * 7)); const hy = g + 0.34 + 0.05 * Math.sin(age * 9); small.push(SB.TOP, x, hy, z, Q.x, Q.y, Q.z, Q.w, k, k, k, s.evolved ? PALE : WIND, s.evolved ? SUN : HUB, 1); flats.push(FK.WHIRL, FO.LYING, x, hy + 0.12 * k, z, -age * 9, k * 0.72, k * 0.72, WHITE, s.evolved ? SUN : WIND, q * 0.85, 0, seed, 2, 0, 0.07); shadow(x, z, k * 0.45, 0.6); if (Math.random() < c.dt * (s.evolved ? 9 : 6)) core.sprites.emit(P.skirt, x, g + 0.1, z, -vx * 1.5, 0.3, -vz * 1.5, 0.6, core.dust); break; }
          case 'scissors': { // one moon, turning; where it was a tenth of a second ago it still hangs in the air, paler
            const k = Math.max(1, s.r * 2.3) * room, a = -age * 15 - s.dir, p = past(s, x, z, now); for (let i = 0; i < 2; i++) { const j = p.n - 2 - i * 2; if (j < 0) break; flats.push(FK.CRESCENT, FO.LYING, p.p[j * 2], y, p.p[j * 2 + 1], a + Math.PI + (i + 1) * 0.9, k * 0.5, k * 0.5, WHITE, s.evolved ? SUN : SILVER, q * (0.55 - i * 0.25), 0, seed, 1); } yawQ(a); small.push(SB.SCISSOR, x, y, z, Q.x, Q.y, Q.z, Q.w, k, k, k, WHITE, WHITE, 1.2); shadow(x, z, k * 0.3, h); break; }
          case 'marble': { const k = Math.max(0.5, s.r * 2) * room, roll = age * s.speed / Math.max(0.5, s.r * 2) * 2; yawQ(Math.atan2(vx, vz)); mulQ(Q.x, Q.y, Q.z, Q.w, Math.sin(roll / 2), 0, 0, Math.cos(roll / 2)); shadow(x, z, k * 0.5, 0);
            if (s.evolved) { things.push(ST.MOON, x, g + k * 0.5, z, Q.x, Q.y, Q.z, Q.w, k, k, k, WHITE, WHITE, 1); flats.push(FK.RING, FO.FACING, x, g + k * 0.5, z, 0, k * 0.72, k * 0.72, MOON, WHITE, q * 0.4, 0.5, seed, 0.16); if (Math.random() < c.dt * 22) core.sprites.emit(P.skirt, x - vx * k * 0.3, g + 0.1, z - vz * k * 0.3, -vx * 2 + vz * (Math.random() * 4 - 2), 0.8, -vz * 2 - vx * (Math.random() * 4 - 2), 1.1, core.dust); } else small.push(SB.MARBLE, x, g + k * 0.5, z, Q.x, Q.y, Q.z, Q.w, k, k, k, col(PEARLS[s.id % 5]), WHITE, 1); break; }
          case 'plane': case 'crane': { // the swallow cuts through the air and beats fast, the crane rows
            const swift = s.kind === 'plane', w = swift ? 18 : 10, bank = Math.sin(age * 4 + seed * 6) * (swift ? 0.45 : 0.2); beat.setRGB(0.16 + (swift ? 0.62 : 0.55) * Math.sin(now * w + s.id), 0, 0); lookQ(vx, vy * 0.6 + Math.sin(age * 5) * 0.06, vz, bank); small.push(swift ? SB.PLANE : SB.CRANE, x, y + (swift ? 0 : 0.05 * Math.sin(now * w + s.id + 2)), z, Q.x, Q.y, Q.z, Q.w, (swift ? 1.1 : 1.05) * room, (swift ? 1.1 : 1.05) * room, (swift ? 1.1 : 1.05) * room, beat, WHITE, 1); shadow(x, z, 0.32, 1.7); break; }
          case 'sledge': { // the head lies along X and turns about its own middle: a dark disc with two golden edges. Whose Warden is down, it lies where it fell
            const lies = s.speed < 0.1 && h < 0.2, k = Math.max(1.25, s.r * 1.5) * room, p = past(s, x, z, now); yawQ(lies ? seed * 6 : -age * 14); if (lies) { small.push(SB.SLEDGE, x, g + 0.2 * k, z, Q.x, Q.y, Q.z, Q.w, k, k, k, WHITE, WHITE, 0.8); break; }
            threads(p, x, y, z, now, q); if (p.vx * vx + p.vz * vz < -0.2) { kit.ring(x, z, 0.8, WHITE, 0.25, BOLT).a = q; p.n = 1; p.p[0] = x; p.p[1] = z; } p.vx = vx; p.vz = vz; small.push(SB.SLEDGE, x, y, z, Q.x, Q.y, Q.z, Q.w, k, k, k, WHITE, WHITE, 1); flats.push(FK.WHIRL, FO.LYING, x, y + 0.02, z, -age * 14, k * 0.62, k * 0.62, BOLT, s.evolved ? SUN : BOLT2, q * 0.6, 0, seed, 2, 0, 0.06); shadow(x, z, k * 0.34, h); break; }
          case 'knife': lookQ(vx, vy, vz, Math.sin(age * 30 + seed * 6) * 0.25); put(SB.KNIFE, 1.3, WHITE); break;
          case 'icewind': { const out = Math.min(1, age * 10) * Math.min(1, Math.max(0, (s.life - age) * 7)), k = Math.max(0.9, s.r) * (0.75 + 0.25 * out) * room; lookQ(vx, 0, vz); small.push(SB.ICEWIND, x, g + 0.55, z, Q.x, Q.y, Q.z, Q.w, k * out, k, k, WHITE, WHITE, 1); flats.push(FK.CRESCENT, FO.LYING, x + vx * 0.2, g + 0.5, z + vz * 0.2, Math.atan2(vx, vz), k * 1.15, k * 0.7, WHITE, col('#8fccff'), q * 0.5 * out, 0, seed, 1); if (Math.random() < c.dt * 12 * (1 - 0.6 * kit.busy)) core.puff(P.rime, 1, x - vx * 0.5, g + 0.5, z - vz * 0.5, 1, 1, 0.5, 0.9); break; }
          case 'button': { const big = s.evolved && s.r > 0.5, k = big ? 0.72 : 0.24; if (big) shadow(x, z, 0.6, h); lookQ(vx, vy, vz); mulQ(Q.x, Q.y, Q.z, Q.w, Math.sin(age * 8 + seed), 0, 0, Math.cos(age * 8 + seed)); put(SB.COIN, k, col(s.evolved ? '#ffc93c' : '#f0c04a'), WHITE, 1.1); break; }
          case 'note': yawQ(Math.sin(age * 6 + seed * 6) * 0.3); mulQ(Q.x, Q.y, Q.z, Q.w, -0.36, 0, 0, 0.933); put(SB.NOTE, 0.95, col(s.evolved ? '#9fb0ff' : '#c8b6ff')); break;
          case 'iron': { // out of a cloud no larger than the fist itself; the ring on the ground says where, half a second before
            const k = Math.max(1, s.r * 0.95) * room, near = Math.min(1, age * 5), R = Math.max(0.9, s.r); shadow(x, z, R * (1.2 - Math.min(0.7, h * 0.05)), 0); kit.under.push(PK.HALO, x, g, z, R * (1.5 - 0.35 * Math.min(1, age * 2)), DEEP, DEEP, 0.75 * near, 1, now, seed); yawQ((s.evolved ? (s.id % 2 ? 0.42 : -0.42) : 0.12)); mulQ(Q.x, Q.y, Q.z, Q.w, Math.sin(-0.1), 0, 0, Math.cos(-0.1)); things.push(ST.IRON, x, y, z, Q.x, Q.y, Q.z, Q.w, k, k, k, WHITE, WHITE, 1); if (flat < 0.1) for (let i = -1; i < 2; i++) flats.push(FK.STREAK, FO.STANDING, x + i * 0.5 * k, y + 1.2 * k, z - 0.35, 0, 0.055, 1.3, WHITE, col('#a8c4f0'), q * 0.8, 0, 0, 0.5);
            const w = Math.min(1, age * 7) * Math.min(1, Math.max(0, (s.life - age) * 3.5)); if (w > 0.02) { yawQ(seed * 0.8 - 0.4); things.push(ST.CLOUD, x, g + 8.8, z - 0.2, Q.x, Q.y, Q.z, Q.w, k * w * 1.05, k * w, k * w, s.evolved ? STORM : CLOUD, WHITE, 1); } break; }
          default: yawQ(s.dir); put(SB.BEAD, 0.3, WHITE);
        }
      }
      // whatever has gone: a hammer that ends at its owner was caught
      if (frame % 2 === 0) for (const [id, p] of paths) if (p.seen < frame - 1) { paths.delete(id); spare.push(p); const h = kit.hero(p.owner); if (h && p.vx * p.vx + p.vz * p.vz > 0.5 && (kit.hx(h) - p.x) ** 2 + (kit.hz(h) - p.z) ** 2 < 1.7) { kit.ring(kit.hx(h), kit.hz(h), 0.6, core.dust, 0.3, WHITE).a = kit.loud(p.owner); core.sprites.emit(P.zap, p.x, kit.y(p.x, p.z) + 1.2, p.z, 0, 0, 0, 0.7); } }
      /** a falling star: the rules let it fly from the Warden in a bow, the picture lets it fall from behind the upper edge onto the same spot at the same moment. Its shadow lies there from the first tick. */
      function star(s: Shot, now: number): void {
        const age = Math.max(0, now - s.bornT), left = Math.max(0, s.life - age), x = s.x + Math.sin(s.dir) * s.speed * left, z = s.z + Math.cos(s.dir) * s.speed * left; if (!kit.near(x, z, 9)) return; const g = kit.y(x, z), k = (s.evolved ? 0.92 : 0.74) * (0.7 + 0.3 * kit.room(x, z)), lean = ((s.id * 0.618) % 1 - 0.5) * 3, q = kit.loud(s.owner), y = g + 0.35 + left * SKY, px = x + lean * left, pz = z - BEHIND * left, l = Math.sqrt(lean * lean + SKY * SKY + BEHIND * BEHIND), u = Math.min(1, age / Math.max(0.1, s.life));
        shadow(x, z, 0.3 + 0.35 * u, 0); kit.under.push(PK.HALO, x, g, z, 0.95 - 0.35 * u, col('#fff0b8'), WHITE, 0.3 + 0.4 * u, 1, now * 2, s.id % 1); if (!kit.near(px, pz - y * 0.6, 3)) return;
        tail(px, y, pz, -lean / l, -SKY / l, BEHIND / l, Math.min(4.6, age * 16), s.evolved ? 0.24 : 0.17, col('#fff8dc'), col(s.evolved ? '#ffc93c' : '#f0bc5a'), 0.5, q); Q.x = face.x; Q.y = face.y; Q.z = face.z; Q.w = face.w; mulQ(Q.x, Q.y, Q.z, Q.w, 0, 0, Math.sin(age * 2.5), Math.cos(age * 2.5)); small.push(SB.THIMBLE, px, y, pz, Q.x, Q.y, Q.z, Q.w, k, k, k, WHITE, WHITE, 1); if (Math.random() < c.dt * 12 * (1 - 0.7 * kit.busy)) core.sprites.emit(P.glint, px, y + 0.3, pz, 0, -0.5, 0, 0.7, col('#fff0b8'), null, 0, 0.7);
      }
      function theirs(s: Shot, x: number, y: number, z: number, g: number, vx: number, vy: number, vz: number, age: number, seed: number): void {
        const w = SPITS[s.kind] ?? SPITS.spit!, u = vx * right.x + vy * right.y + vz * right.z, v = vx * up.x + vy * up.y + vz * up.z, a = Math.atan2(u, v), beat = 1 + 0.08 * Math.sin(age * 22), R = Math.max(0.34, s.r * 1.15) * beat, L = R * (s.kind === 'sting' ? 3 : s.kind === 'spore' ? 1.15 : 2), off = L - R, sa = Math.sin(a) * off, ca = Math.cos(a) * off, W = s.kind === 'sting' ? R * 0.62 : R;
        top.push(FK.FOE, FO.FACING, x - right.x * sa - up.x * ca, y - right.y * sa - up.y * ca, z - right.z * sa - up.z * ca, a, W, L, col(w[0]), col(w[1]), 1, 0, seed);
        if (s.kind === 'sting') { lookQ(vx, vy, vz, age * 12); small.push(SB.STING, x, y, z, Q.x, Q.y, Q.z, Q.w, R * 1.3, R * 1.3, R * 1.3, WHITE, WHITE, 1); } else if (s.kind === 'web') { lookQ(vx, vy, vz, age * 7); small.push(SB.WEB, x, y, z, Q.x, Q.y, Q.z, Q.w, R * 1.5, R * 1.5, R * 1.5, WHITE, WHITE, 1); }
        else if (s.kind === 'spore') for (let i = 0; i < 3; i++) { const b = age * 2.4 + i * TAU / 3; yawQ(b); small.push(SB.SPORE, x + Math.cos(b) * R * 1.25, y + Math.sin(b * 1.7) * 0.15, z + Math.sin(b) * R * 1.25, Q.x, Q.y, Q.z, Q.w, 0.36, 0.36, 0.36, WHITE, WHITE, 1); }
        if (marks++ < 70) over.push(PK.MARK, x, g, z, Math.max(0.42, s.r + 0.12), RED, WHITE, 0.95, 0, age, seed);
      }
    },
  };
};
