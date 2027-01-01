/** The five that have names. Each has three moves one can learn, all drawn on the ground beforehand, and two changes of temper (at two thirds and at one third of their health) that make the pattern longer, never quicker to read. The first of the night is known by phase 8: it comes with helpers, and from half its health on its moves come two and two. The great one is phase 9. */
import { lerpAngle } from '@/core/math';
import { FF, type EnemyId } from '../types';
import type { Hand } from './hand';
import type { Mob, World } from './world';
import { act, aim, blast, patch, spit, tell, type Want } from './foes';

type Move = 'fan' | 'leap' | 'brood' | 'run' | 'tail' | 'curl' | 'jump' | 'quake' | 'meal' | 'swoop' | 'dust' | 'dark' | 'breath' | 'land' | 'flock';
interface Temper { move: Move | '' | 'roar'; /** clock of the move, step within it, how often it has been repeated */ t: number; step: number; n: number; x: number; z: number; dir: number; rage: number; turn: number; hp: number; /** the next move follows at once */ twice: boolean }
const TEMPER = new WeakMap<Mob, Temper>();
const MOVES: Record<string, Move[]> = { spider: ['fan', 'leap', 'brood'], centipede: ['run', 'tail', 'curl'], mouse: ['jump', 'quake', 'meal'], hawkmoth: ['swoop', 'dust', 'dark'], dragon: ['breath', 'land', 'flock'] };
/** who comes to the help of the first one when half of it is gone */ const HELP: Record<string, EnemyId> = { spider: 'spiderling', centipede: 'larva', mouse: 'dustbunny', hawkmoth: 'moth', dragon: 'hornet' };
/** what stands round them when their temper changes */ const RING: Record<string, 'spiderling' | 'moth' | 'dustling' | 'ant' | 'bats'> = { spider: 'spiderling', hawkmoth: 'moth', mouse: 'dustling', dragon: 'bats' };
/** the dragon: her lanes from left to right, how wide and how long, one after the other so many seconds apart; back again after so long. Landing: r, warning, how high, how long she pants. Her bats: in a row, so many, with one gap, so fast, for so long, so far apart. */
const FIRE = { lanes: [-0.56, -0.28, 0, 0.28, 0.56], more: [-0.84, -0.56, -0.28, 0, 0.28, 0.56, 0.84], r: 0.9, len: 11, warn: 0.95, apart: 0.18, back: 0.5, dmg: 0.85 }, LAND = { r: 3.8, warn: 1, up: 2.8, pant: 1.8, ash: 12 }, FLOCK = { n: 14, more: 6, gap: 3, v: 5, t: 4, apart: 1.1, far: 17 };
/** seconds of plain walking between two moves, by temper */ const REST = [3, 2.5, 2];
export const temperOf = (m: Mob): Temper => { let b = TEMPER.get(m); if (!b) TEMPER.set(m, b = { move: '', t: 2.2, step: 0, n: 0, x: 0, z: 0, dir: 0, rage: 0, turn: 0, hp: 0, twice: false }); return b; };

export function bossThink(w: World, m: Mob, T: Hand | undefined, d: number, dt: number, want: Want): void {
  const f = m.f, b = temperOf(m), great = m.phase === 9, first = m.phase === 8; if (!T || T.h.state !== 'alive') { want.v *= 0.4; return; } const h = T.h, heavy = m.dmg * 1.45;
  const rest = (k = 1): void => { b.move = ''; b.twice = first && b.rage > 0 && !b.twice; b.t = b.twice ? 0.45 : REST[b.rage] * k * (great ? 0.85 : 1); b.step = 0; b.n = 0; act(w, m, '', 0); f.flags &= ~(FF.WINDUP | FF.CHARGING | FF.CURLED); }, still = (): void => { want.v = 0; }, face = (): void => { f.dir = lerpAngle(f.dir, Math.atan2(h.x - f.x, h.z - f.z), 0.2); };
  const rage = first ? (f.hp < f.maxHp * 0.5 ? 1 : 0) : f.hp < f.maxHp * 0.34 ? 2 : f.hp < f.maxHp * 0.67 ? 1 : 0; if (rage > b.rage && b.move !== 'leap' && b.move !== 'jump' && b.move !== 'swoop' && b.move !== 'land') { b.rage = rage; f.flags &= ~(FF.WINDUP | FF.CHARGING | FF.CURLED); b.move = 'roar'; b.t = 1.1; act(w, m, 'roar', 1.1); if (m.type === 'centipede' && rage) { m.armour = Math.max(0, m.armour - 2); m.pace *= 1.12; } }
  b.t -= dt;
  switch (b.move) {
    case '': if (d < m.r + 1) want.v *= 0.5; if (b.t <= 0) { const l = MOVES[m.type] ?? MOVES.mouse; b.move = l[b.turn++ % 3]; if (b.move === 'meal' && f.hp > f.maxHp * 0.85) b.move = l[b.turn++ % 3]; b.step = 0; b.n = 0; b.t = 0; } return;
    case 'roar': still(); face(); if (b.t <= 0) { ring(w, m, RING[m.type] ?? 'ant', 8 + b.rage * 4 + (great ? 6 : 0)); if (first && b.rage) w.spawn(HELP[m.type] ?? 'beetle', f.x - Math.sin(f.dir) * (m.r + 2), f.z - Math.cos(f.dir) * (m.r + 2), { elite: true, rising: true, hp: 0.6, dir: f.dir }); rest(0.6); } return;
    // ---- spider
    case 'fan': { still(); const k = 2 + b.rage; if (b.step === 0) { face(); b.dir = Math.atan2(h.x - f.x, h.z - f.z); b.t = 0.85; b.step = 1; f.flags |= FF.WINDUP; act(w, m, 'spit', 0.85); for (let i = -k; i <= k; i++) tell(w, m, f.x, f.z, 0.5, 0.85, b.dir + i * 0.26, 13); } else if (b.t <= 0) { f.flags &= ~FF.WINDUP; for (let i = -k; i <= k; i++) { const a = b.dir + i * 0.26; spit(w, m, a, 10, m.dmg * 0.7, 'web', 1.35, 0.45); if (i % 2 === 0) patch(w, 'web', f.x + Math.sin(a) * 9, f.z + Math.cos(a) * 9, 1.8, 6, 0.5); } if (great && b.n++ < 1) { b.step = 0; b.t = 0; } else rest(); } return; }
    case 'leap': jump(w, m, T, b, want, dt, 3, 1, heavy, () => { patch(w, 'web', f.x, f.z, 2.6, 6, 0.5); if (b.n++ < b.rage) { b.step = 0; b.t = 0.35; } else rest(); }); return;
    case 'brood': still(); if (b.step === 0) { b.step = 1; b.t = 0.9; act(w, m, 'summon', 0.9); } else if (b.t <= 0) { ring(w, m, 'spiderling', 6 + b.rage * 3 + (great ? 5 : 0)); rest(); } return;
    // ---- centipede
    case 'run': case 'swoop': { const air = b.move === 'swoop', r = air ? 1.5 : 1.3, len = air ? 19 : 16, warn = b.n ? 0.72 : 0.95;
      if (b.step === 0) { still(); if (b.t > 0) { face(); return; } aim(T, m, 0.3); b.dir = Math.atan2(m.fx, m.fz); b.step = 1; b.t = warn; f.flags |= FF.WINDUP; act(w, m, 'windup', warn); tell(w, m, f.x, f.z, r, warn, b.dir, len); }
      else if (b.step === 1) { still(); f.dir = lerpAngle(f.dir, b.dir, 0.35); if (b.t <= 0) { b.step = 2; const v = air ? 19 : 15; b.t = len / v; m.a = v; f.flags = (f.flags & ~FF.WINDUP) | FF.CHARGING; act(w, m, air ? 'dive' : 'charge', b.t); } }
      else { want.x = m.fx; want.z = m.fz; want.v = m.a; if (air) f.alt = Math.max(0.6, f.alt - dt * 6); if (b.t <= 0) { f.flags &= ~FF.CHARGING; act(w, m, '', 0); if (b.n++ < 1 + b.rage + (great ? 1 : 0)) { b.step = 0; b.t = 0.3; } else rest(1.15); } } if (air && b.step < 2) f.alt = Math.min(m.def.alt, f.alt + dt * 3); return; }
    case 'tail': { const r = 4.4 * (great ? 1.15 : 1); if (b.step === 0) { if (d > 5 && b.t > -1.6) { want.v *= 1.5; return; } still(); b.step = 1; b.t = 0.85; f.flags |= FF.WINDUP; act(w, m, 'sweep', 0.85); tell(w, m, f.x, f.z, r, 0.85); } else { still(); if (b.t <= 0) { w.emit({ e: 'burst', what: 'foe', x: f.x, z: f.z, r }); blast(w, m, f.x, f.z, r, heavy); if (b.n++ < b.rage) { b.step = 0; b.t = 0; } else rest(); } } return; }
    case 'curl': still(); if (b.step === 0) { b.step = 1; b.t = 0.8; f.flags |= FF.CURLED; act(w, m, 'curl', 3.2); } else if (b.t <= 0) { const n = 10 + b.rage * 2, o = b.step * 0.31; if (b.step <= 2 + b.rage) { for (let i = 0; i < n; i++) spit(w, m, o + i * 6.283 / n, 6.2, m.dmg * 0.65, 'sting', 2.6, 0.32); b.step++; b.t = 0.75; } else rest(1.2); } return;
    // ---- mouse
    case 'jump': jump(w, m, T, b, want, dt, 3.6, 0.95, heavy, () => { if (b.n++ < 1 + b.rage) { b.step = 0; b.t = 0.3; } else rest(1.1); }); return;
    case 'quake': { still(); const n = b.rage > 1 || great ? 6 : 4, len = 12; if (b.step === 0) { b.dir = Math.atan2(h.x - f.x, h.z - f.z) + (b.n ? Math.PI / n : 0); b.step = 1; b.t = 0.95; f.flags |= FF.WINDUP; act(w, m, 'sweep', 0.95); for (let i = 0; i < n; i++) tell(w, m, f.x, f.z, 1.15, 0.95, b.dir + i * 6.283 / n, len); } else if (b.t <= 0) { w.emit({ e: 'burst', what: 'foe', x: f.x, z: f.z, r: 3 }); for (let i = 0; i < n; i++) blast(w, m, f.x, f.z, 1.15, heavy, b.dir + i * 6.283 / n, len); if (b.n++ < b.rage) { b.step = 0; b.t = 0; } else rest(); } return; }
    case 'meal':   // hits during the meal spoil it
      still(); if (b.step === 0) { b.step = 1; b.t = 3.4; b.hp = f.hp; act(w, m, 'summon', 3.4); } else { f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.022 * dt); if (b.hp - f.hp > f.maxHp * 0.045) { act(w, m, '', 0); w.ail(m, 'stun', 6); rest(1.3); } else if (b.t <= 0) { rest(0.7); m.dmg *= 1.05; } } return;
    // ---- hawkmoth
    case 'dust': { still(); const n = 2 + b.rage; if (b.step === 0) { b.step = 1; b.t = 0.95; f.flags |= FF.WINDUP; act(w, m, 'gust', 0.95); b.dir = w.rng.next() * 6.283; for (let i = 0; i < n; i++) { const p = dustAt(b.dir, i, h.x, h.z); tell(w, m, p[0], p[1], 3, 0.95); } b.x = h.x; b.z = h.z; } else if (b.t <= 0) { for (let i = 0; i < n; i++) { const p = dustAt(b.dir, i, b.x, b.z); patch(w, 'dust', p[0], p[1], 3, 6, 0.6, m.dmg * 0.45); blast(w, m, p[0], p[1], 3, m.dmg * 0.6); } rest(); } return; }
    case 'dark': still(); if (b.step === 0) { b.step = 1; b.t = 1; act(w, m, 'roar', 1); w.emit({ e: 'warn', what: 'dark', type: m.type, dur: 7 }); } else if (b.t <= 0) { ring(w, m, 'moth', 8 + b.rage * 4 + (great ? 6 : 0)); rest(); } return;
    // ---- dragon
    case 'breath': {   // all lanes are told at once, and go off in the order in which they are
      still(); const l = b.rage > 1 ? FIRE.more : FIRE.lanes, n = l.length, lane = (i: number): number => b.dir + l[b.n % 2 ? n - 1 - i : i]; if (b.step === 0) { const warn = b.n ? FIRE.back : FIRE.warn; if (!b.n) { f.dir = Math.atan2(h.x - f.x, h.z - f.z); b.dir = f.dir; act(w, m, 'spit', warn + n * FIRE.apart); } f.flags |= FF.WINDUP; b.step = 1; b.t = warn; for (let i = 0; i < n; i++) tell(w, m, f.x, f.z, FIRE.r, warn + i * FIRE.apart, lane(i), FIRE.len); return; }
      if (b.t > 0) return; f.flags &= ~FF.WINDUP; const i = b.step - 1, a = lane(i), s = Math.sin(a), c = Math.cos(a); blast(w, m, f.x, f.z, FIRE.r, heavy * FIRE.dmg, a, FIRE.len); for (const k of [3.5, 7, 10.5]) w.emit({ e: 'burst', what: 'foe', x: f.x + s * k, z: f.z + c * k, r: FIRE.r + 0.3 }); if (i % 2 === 0) patch(w, 'dust', f.x + s * FIRE.len, f.z + c * FIRE.len, 1.6, 5, 0.65, m.dmg * 0.4);
      b.t = FIRE.apart; if (++b.step > n) { if (b.rage > 0 && b.n++ < 1) { b.step = 0; b.t = 0; } else rest(); } return; }
    case 'land': if (b.step === 3) { still(); if (b.t <= 0) { if (great && b.n++ < 1) { b.step = 0; b.t = 0.2; act(w, m, '', 0); } else rest(0.8); } return; }   // after that she needs a breath
      jump(w, m, T, b, want, dt, LAND.r, LAND.warn, heavy, () => { if (b.rage > 0) for (let i = 0; i < LAND.ash; i++) spit(w, m, f.dir + i * 6.283 / LAND.ash, 6, m.dmg * 0.65, 'sting', 2.6, 0.32); b.step = 3; b.t = LAND.pant; m.bareT = w.now + LAND.pant; m.downT = LAND.pant - 0.3; act(w, m, 'curl', LAND.pant); }, LAND.up); return;
    case 'flock': still(); if (b.step === 0) { b.step = 1; b.t = 0.9; act(w, m, 'summon', 0.9); } else if (b.t <= 0) { bats(w, m, T, b.rage); rest(); } return;
  }
}
const dustAt = (dir: number, i: number, x: number, z: number): [number, number] => (i === 0 ? [x, z] : [x + Math.sin(dir + i * 2.1) * 5.5, z + Math.cos(dir + i * 2.1) * 5.5]);
/** crouch, shadow on the ground, up, down */
function jump(w: World, m: Mob, T: Hand, b: Temper, want: Want, dt: number, r: number, warn: number, dmg: number, done: () => void, up = 3): void {
  const f = m.f, h = T.h, air = 0.5; if (b.step === 0) { want.v = 0; if (b.t > 0) return; const p = w.free(h.x + (h.x - h.px) * 30 * 0.35, h.z + (h.z - h.pz) * 30 * 0.35, 0.9), dx = p.x - f.x, dz = p.z - f.z, q = Math.hypot(dx, dz) || 1, k = Math.min(1, 15 / q); b.x = f.x + dx * k; b.z = f.z + dz * k; b.step = 1; b.t = warn - air; f.flags |= FF.WINDUP; act(w, m, 'windup', b.t); tell(w, m, b.x, b.z, r, warn); f.dir = Math.atan2(dx, dz); }
  else if (b.step === 1) { want.v = 0; if (b.t <= 0) { b.step = 2; b.t = air; const dx = b.x - f.x, dz = b.z - f.z, q = Math.hypot(dx, dz) || 1; m.fx = dx / q; m.fz = dz / q; m.a = q / air; f.flags &= ~FF.WINDUP; act(w, m, 'dive', air); } }
  else { want.x = m.fx; want.z = m.fz; want.v = m.a; f.alt = m.def.alt + Math.sin(Math.max(0, Math.min(1, 1 - b.t / air)) * Math.PI) * up; if (b.t <= 0) { f.alt = m.def.alt; want.v = 0; act(w, m, '', 0); w.emit({ e: 'burst', what: 'foe', x: f.x, z: f.z, r }); blast(w, m, f.x, f.z, r, dmg); done(); } }
}
/** a row of bats from one side of the picture, straight across, with a gap one can stand in */
function bats(w: World, m: Mob, T: Hand, rage: number): void {
  const a = w.rng.next() * 6.283, s = Math.sin(a), c = Math.cos(a), n = FLOCK.n + FLOCK.more * rage, half = ((n - 1) * FLOCK.apart + FLOCK.gap) / 2, hole = w.rng.int(Math.floor(n * 0.25), Math.ceil(n * 0.75)); for (let i = 0; i < n; i++) { const u = i * FLOCK.apart + (i >= hole ? FLOCK.gap : 0) - half, q = w.spawn('bats', T.h.x - s * FLOCK.far + c * u, T.h.z - c * FLOCK.far - s * u, { ev: true, dir: a, form: FLOCK.t, to: T.slot, xp: 0.5 }); q.pace = FLOCK.v; }
}
function ring(w: World, m: Mob, type: 'spiderling' | 'moth' | 'dustling' | 'ant' | 'bats', n: number): void { const o = w.rng.next() * 6.283; for (let i = 0; i < n; i++) { const a = o + i * 6.283 / n, r = m.r + 1.8 + (i % 2) * 1.2; w.spawn(type, m.f.x + Math.sin(a) * r, m.f.z + Math.cos(a) * r, { rising: true, ev: true, dir: a, xp: 0.5 }); } }
