/** Everything that flies: a small solid thing, and one hard streak behind it that says where it came from. Ours are warm or in their weapon's colour; theirs all speak one language: dark heart, red-orange rim, a mark on the ground. */
import type * as THREE from 'three';
import { col } from '@/view/fx/common';
import { C_BEADS, C_BUTTONS } from '@/view/fx/recipes';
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
const TAIL: Partial<Record<ShotKind, Tail>> = {
  arrow: [0.075, 0.075, '#fff0bc', '#e8a83c', '#a8ffd2', '#6a5cff', 0.9], splitarrow: [0.06, 0.07, '#d8c4ff', '#4ad8a8', '#a8ffd2', '#8a5cff', 0.7], ink: [0.17, 0.11, '#8a5cff', '#2c1470', '#b98cff', '#3a1a90', 0.25], matches: [0.12, 0.11, '#fff0a0', '#ffc21a', '#fff6c8', '#ffc21a', 0.5],
  needle: [0.055, 0.2, '#ff5a72', '#d01c3c', '#ff8ab8', '#c02c8c', 0.25], ball: [0.075, 0.06, '#fff6d0', '#ffcf3c', '#fff6d0', '#ffcf3c', 1], soldierball: [0.05, 0.06, '#fff6d0', '#e8b83a', '#fff6d0', '#e8b83a', 0.8], bead: [0.045, 0.05, '#fff0d0', '#d8b45a', '#fff0d0', '#d8b45a', 0.3], shell: [0.1, 0.07, '#fff0c0', '#d8b45a', '#fff0c0', '#ffd045', 0.3],
  pin: [0.05, 0.07, '#f2f6ff', '#8fa8d8', '#ffe9b0', '#d8a03c', 0.8], plane: [0.045, 0.16, '#ffffff', '#a8c4f0', '#ffffff', '#ffb0c0', 0.8], crane: [0.05, 0.15, '#fff6e0', '#ff9ab0', '#fff6e0', '#ff8aa8', 0.7], button: [0.05, 0.06, '#ffe9a0', '#e0a03c', '#ffe9a0', '#ffb93c', 0.5], marble: [0.16, 0.07, '#d8f4ff', '#4a9ae8', '#fff0b0', '#ffb03a', 0.2],
};
const MARBLES = ['#4a9ae8', '#e8586a', '#5abf7a', '#f0b23c', '#9a6ae0'], TOPS: [string, string][] = [['#e5483c', '#2f6fd0'], ['#2f9a7a', '#ffc93c'], ['#8a4ad0', '#ff8a3c']];
const SPITS: Partial<Record<ShotKind, [string, string]>> = { spit: ['#ff5a1e', '#3a5a10'], web: ['#ff5a1e', '#6a5a78'], sting: ['#ff4018', '#2a0a10'], spore: ['#ff6a1e', '#5a7a18'] };
const RED = col('#ff4320');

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
  return {
    update(c) {
      const A = c.alpha, now = c.now, e = c.engine.camera.matrixWorld.elements; right.x = e[0]; right.y = e[1]; right.z = e[2]; up.x = e[4]; up.y = e[5]; up.z = e[6]; marks = drops = 0;
      for (const s of c.state.shots) {
        const x = s.px + (s.x - s.px) * A, z = s.pz + (s.z - s.pz) * A; if (!kit.near(x, z, 1.5 + s.r)) continue;
        const g = kit.y(x, z), h = Math.max(0.06, s.ph + (s.h - s.ph) * A), y = g + h, age = Math.max(0, now - s.bornT); let vx = s.x - s.px, vy = s.h - s.ph, vz = s.z - s.pz; const l = Math.sqrt(vx * vx + vy * vy + vz * vz), flat = Math.sqrt(vx * vx + vz * vz); if (l > 0.004) { vx /= l; vy /= l; vz /= l; } else { vx = Math.sin(s.dir); vy = 0; vz = Math.cos(s.dir); }
        const q = kit.loud(s.owner), seed = (s.id * 0.618) % 1, sp = l > 0.004 ? l * 30 : s.speed, t = TAIL[s.kind]; if (s.owner < 0) { theirs(s, x, y, z, g, vx, vy, vz, age, seed); continue; }
        if (t) tail(x, y, z, vx, vy, vz, Math.min(4.2, Math.min(sp * t[1], sp * age)) * (s.crit ? 1.25 : 1), t[0] * (s.crit ? 1.5 : 1) * (s.kind === 'marble' || s.kind === 'shell' ? Math.max(1, s.r / 0.45) : 1), s.crit ? col('#ffe27a') : col(s.evolved ? t[4] : t[2]), s.crit ? col('#ffc21a') : col(s.evolved ? t[5] : t[3]), t[6], q * 0.95);
        const room = kit.room(x, z); AT.x = x; AT.y = y; AT.z = z; AT.k = room;
        switch (s.kind) {
          case 'arrow': lookQ(vx, vy, vz); put(s.evolved ? SB.LONGARROW : SB.ARROW, s.evolved ? 1 : 1.25, col(s.evolved ? '#8affc8' : '#ffcf5a')); break;
          case 'splitarrow': lookQ(vx, vy, vz); put(SB.SPLIT, 0.85, col('#c8ffe6')); break;
          case 'wave': { const k = s.evolved ? 1.15 : 1, w = Math.max(0.9, s.r) * 1.35 * k, out = Math.min(1, age * 9) * Math.min(1, Math.max(0, (s.life - age) * 6)); flats.push(FK.CRESCENT, FO.LYING, x, g + 0.55, z, Math.atan2(vx, vz), w * (0.7 + 0.3 * out), w * 0.85, col('#fff0a0'), col('#ffc21a'), q * out, 0, seed, 1); break; }
          case 'ink': { const b = 1 + 0.12 * Math.sin(now * 19 + seed * 9); lookQ(vx, vy, vz); small.push(SB.INK, x, y, z, Q.x, Q.y, Q.z, Q.w, 1.05 / b, 1.05 / b, 1.1 * b, WHITE, WHITE, 1); if (Math.random() < c.dt * 9) core.sprites.emit(P.drop, x, y, z, -vx, 0.4, -vz, 1.1, col('#7a4ae0'), col('#e9ddff')); break; }
          case 'matches': shadow(x, z, 0.36, h); lookQ(vx, 0, vz); mulQ(Q.x, Q.y, Q.z, Q.w, Math.sin(age * 5), 0, 0, Math.cos(age * 5)); put(SB.MATCHES, 1, WHITE, WHITE, 1); if (Math.random() < c.dt * 14 * (1 - 0.6 * kit.busy)) core.sprites.emit(P.flame, x, y - 0.1, z, 0, 0.3, 0, 0.8, null, null, 0, 0.6); break;
          case 'needle': lookQ(vx, vy, vz); put(SB.NEEDLE, 1.5, WHITE); break;
          case 'ball': case 'soldierball': lookQ(vx, vy, vz); put(SB.BALL, s.kind === 'ball' ? 0.26 : 0.18); break;
          case 'shell': shadow(x, z, 0.5, h); lookQ(vx, vy, vz); mulQ(Q.x, Q.y, Q.z, Q.w, Math.sin(age * 4.5), 0, 0, Math.cos(age * 4.5)); put(SB.THIMBLE, s.evolved ? 0.86 : 0.7); if (Math.random() < c.dt * 9 * (1 - 0.7 * kit.busy)) core.sprites.emit(P.smoke, x, y, z, 0, 0.2, 0, 0.45, null, null, 0, 0.5); break;
          case 'bead': shadow(x, z, 0.2, h); lookQ(vx, vy, vz, age * 9); put(SB.BEAD, 0.34, C_BEADS[s.id % C_BEADS.length], WHITE); break;
          case 'pin': lookQ(vx, vy, vz); put(SB.PIN, 1.05, C_BEADS[s.id % C_BEADS.length]); break;
          case 'top': { const k = Math.max(0.75, s.r * 1.55) * room, w = TOPS[s.evolved ? 2 : s.id % 2], lean = 0.16 + 0.08 * Math.sin(age * 5); lookQ(vx * lean, 1, vz * lean); mulQ(Q.x, Q.y, Q.z, Q.w, Math.sin(Math.PI / 4), 0, 0, Math.cos(Math.PI / 4)); mulQ(Q.x, Q.y, Q.z, Q.w, 0, Math.sin(age * 14), 0, Math.cos(age * 14)); small.push(SB.TOP, x, g + 0.05, z, Q.x, Q.y, Q.z, Q.w, k, k, k, col(w[0]), col(w[1]), 1); flats.push(FK.WHIRL, FO.LYING, x, g + 0.42 * k, z, 0, k * 0.95, k * 0.95, WHITE, col(s.evolved ? '#ffc93c' : '#ffb07a'), q * 0.8, 0, seed, 3, 2.2, 0.075); shadow(x, z, k * 0.42, 0); if (Math.random() < c.dt * (s.evolved ? 9 : 6)) core.sprites.emit(P.skirt, x, g + 0.1, z, -vx * 1.5, 0.3, -vz * 1.5, 0.6, core.dust); break; }
          case 'scissors': { const open = 0.42 * Math.abs(Math.sin(age * 13)) + 0.06, k = Math.max(0.9, s.r * 1.7) * room, yaw = Math.atan2(vx, vz); for (let i = -1; i < 2; i += 2) { const a = yaw + i * open, sy = Math.sin(a / 2), cy = Math.cos(a / 2); if (i < 0) { Q.x = 0; Q.y = sy; Q.z = 0; Q.w = cy; } else mulQ(0, sy, 0, cy, 0, 0, 1, 0); small.push(SB.SCISSOR, x, y + i * 0.02, z, Q.x, Q.y, Q.z, Q.w, k, k, k, WHITE, WHITE, 1.2); } flats.push(FK.SNIP, FO.LYING, x + vx * 0.15 * k, y, z + vz * 0.15 * k, yaw, k * 0.95, k * 0.95, WHITE, col(s.evolved ? '#ffcf5a' : '#a8c8ff'), q * 0.75, 0, seed); break; }
          case 'marble': { const k = Math.max(0.5, s.r * 2) * room, roll = age * s.speed / Math.max(0.5, s.r * 2) * 2, cc = s.evolved ? '#ffb93c' : MARBLES[s.id % 5]; yawQ(Math.atan2(vx, vz)); mulQ(Q.x, Q.y, Q.z, Q.w, Math.sin(roll / 2), 0, 0, Math.cos(roll / 2)); small.push(SB.MARBLE, x, g + k * 0.5, z, Q.x, Q.y, Q.z, Q.w, k, k, k, col(cc), s.evolved ? col('#e0263c') : WHITE, 1); shadow(x, z, k * 0.5, 0); if (s.evolved && Math.random() < c.dt * 22) core.sprites.emit(P.skirt, x - vx * k * 0.3, g + 0.1, z - vz * k * 0.3, -vx * 2 + vz * (Math.random() * 4 - 2), 0.8, -vz * 2 - vx * (Math.random() * 4 - 2), 1.1, core.dust); break; }
          case 'plane': { const bank = Math.sin(age * 4 + seed * 6) * 0.4; lookQ(vx, vy * 0.6 + Math.sin(age * 5) * 0.06, vz, bank); put(SB.PLANE, 1.05, col(['#3f7fe0', '#e5483c', '#2f9a7a'][s.id % 3])); shadow(x, z, 0.3, 1.6); break; }
          case 'crane': { const f = Math.sin(age * 11 + seed * 6) * 0.65 + 0.12, yaw = Math.atan2(vx, vz), sy = Math.sin(yaw / 2), cy = Math.cos(yaw / 2), k = (s.evolved ? 1.05 : 0.95) * room; Q.x = 0; Q.y = sy; Q.z = 0; Q.w = cy; put(SB.CRANE, k / room); const w = col('#ff8aa8'); for (let i = 0; i < 2; i++) { const a = i ? Math.PI - f : f; mulQ(0, sy, 0, cy, 0, 0, Math.sin(a / 2), Math.cos(a / 2)); small.push(SB.WING, x, y + 0.06, z, Q.x, Q.y, Q.z, Q.w, k, k, k, w, w, 1); } shadow(x, z, 0.32, 1.8); break; }
          case 'button': { const big = s.evolved && s.r > 0.5, k = big ? 0.72 : 0.24; if (big) shadow(x, z, 0.6, h); lookQ(vx, vy, vz); mulQ(Q.x, Q.y, Q.z, Q.w, Math.sin(age * 8 + seed), 0, 0, Math.cos(age * 8 + seed)); put(SB.COIN, k, s.evolved || s.id % 4 === 0 ? col('#ffc93c') : C_BUTTONS[s.id % C_BUTTONS.length], WHITE, 1); break; }
          case 'note': yawQ(Math.sin(age * 6 + seed * 6) * 0.3); mulQ(Q.x, Q.y, Q.z, Q.w, -0.36, 0, 0, 0.933); put(SB.NOTE, 0.95, col(s.evolved ? '#aab8ff' : '#ffd45a')); break;
          case 'iron': { shadow(x, z, Math.max(0.9, s.r) * (1.2 - Math.min(0.7, h * 0.05)), 0); yawQ(s.dir); mulQ(Q.x, Q.y, Q.z, Q.w, Math.sin(-0.1), 0, 0, Math.cos(-0.1)); const k = Math.max(1, s.r * 0.95) * room; things.push(ST.IRON, x, y, z, Q.x, Q.y, Q.z, Q.w, k, k, k, WHITE, WHITE, 1); if (flat < 0.1) for (let i = -1; i < 2; i++) flats.push(FK.STREAK, FO.STANDING, x + i * 0.45 * k, y + 0.8 * k, z - 0.05, 0, 0.05, 1.3, WHITE, col('#a8c4f0'), q * 0.8, 0, 0, 0.5); break; }
          default: yawQ(s.dir); put(SB.BEAD, 0.3, WHITE);
        }
      }
      function theirs(s: Shot, x: number, y: number, z: number, g: number, vx: number, vy: number, vz: number, age: number, seed: number): void {
        const w = SPITS[s.kind] ?? SPITS.spit!, u = vx * right.x + vy * right.y + vz * right.z, v = vx * up.x + vy * up.y + vz * up.z, a = Math.atan2(u, v), beat = 1 + 0.08 * Math.sin(age * 22), R = Math.max(0.34, s.r * 1.15) * beat, L = R * (s.kind === 'sting' ? 3 : s.kind === 'spore' ? 1.15 : 2), off = L - R, sa = Math.sin(a) * off, ca = Math.cos(a) * off, W = s.kind === 'sting' ? R * 0.62 : R;
        top.push(FK.FOE, FO.FACING, x - right.x * sa - up.x * ca, y - right.y * sa - up.y * ca, z - right.z * sa - up.z * ca, a, W, L, col(w[0]), col(w[1]), 1, 0, seed);
        if (s.kind === 'web') { lookQ(vx, vy, vz, age * 7); small.push(SB.WEB, x, y, z, Q.x, Q.y, Q.z, Q.w, R * 1.5, R * 1.5, R * 1.5, WHITE, WHITE, 1); }
        else if (s.kind === 'spore') for (let i = 0; i < 3; i++) { const b = age * 2.4 + i * TAU / 3; yawQ(b); small.push(SB.SPORE, x + Math.cos(b) * R * 1.25, y + Math.sin(b * 1.7) * 0.15, z + Math.sin(b) * R * 1.25, Q.x, Q.y, Q.z, Q.w, 0.36, 0.36, 0.36, WHITE, WHITE, 1); }
        if (marks++ < 70) over.push(PK.MARK, x, g, z, Math.max(0.42, s.r + 0.12), RED, WHITE, 0.95, 0, age, seed);
      }
    },
  };
};
