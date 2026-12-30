/** Each diorama's air: two to four looping beds that follow the light, and small things that happen in the distance. */
import type { Bank } from './bank';
import { clamp, smooth01 } from './dsp/core';
import { shotVariants } from './dsp/ambience';
import { settle, type Mix } from './mix';
import type { SceneId } from './music';

interface BedUse { id: string; day: number; night: number; pan?: number }
interface ShotUse { id: string; every: [number, number]; day: number; night: number; send?: number; rate?: number /* random pitch spread, semitones */ }
interface Air { beds: BedUse[]; shots: ShotUse[] }
const AIR: Record<string, Air> = {
  menu: { beds: [{ id: 'room', day: 1, night: 1 }], shots: [{ id: 'floorboard', every: [16, 45], day: 0.6, night: 0.6, send: 0.5 }, { id: 'clock_strike', every: [70, 130], day: 0.6, night: 0.6, send: 0.5 }] },
  cove: { beds: [{ id: 'sea', day: 1, night: 0.85 }, { id: 'lap', day: 0.7, night: 0.8 }, { id: 'wind', day: 0.35, night: 0.5 }], shots: [{ id: 'gull', every: [7, 22], day: 1, night: 0.06, send: 0.6, rate: 2 }, { id: 'buoy', every: [18, 40], day: 0.7, night: 1, send: 0.7 }, { id: 'foghorn', every: [40, 80], day: 0.15, night: 1, send: 0.8 }, { id: 'rope', every: [14, 34], day: 0.8, night: 0.8, send: 0.3 }] },
  mill: { beds: [{ id: 'wheat', day: 1, night: 0.6 }, { id: 'wind', day: 0.6, night: 0.45 }, { id: 'brook', day: 0.5, night: 0.6, pan: 0.3 }, { id: 'crickets', day: 0.12, night: 1 }], shots: [{ id: 'songbird', every: [4, 12], day: 1, night: 0, send: 0.4, rate: 3 }, { id: 'cuckoo', every: [35, 80], day: 0.8, night: 0, send: 0.8 }, { id: 'cowbell', every: [14, 34], day: 0.9, night: 0.25, send: 0.6, rate: 3 }, { id: 'wheel_creak', every: [9, 20], day: 0.9, night: 0.9, send: 0.25 }, { id: 'owl', every: [28, 60], day: 0, night: 0.8, send: 0.8 }] },
  stave: { beds: [{ id: 'forest', day: 1, night: 0.9 }, { id: 'leaves', day: 0.6, night: 0.4 }, { id: 'crickets', day: 0, night: 0.45 }], shots: [{ id: 'songbird', every: [6, 16], day: 0.9, night: 0, send: 0.7, rate: 4 }, { id: 'raven', every: [18, 42], day: 1, night: 0.2, send: 0.8, rate: 2 }, { id: 'owl', every: [13, 32], day: 0, night: 1, send: 0.9, rate: 2 }, { id: 'bough', every: [14, 36], day: 0.8, night: 1, send: 0.5 }] },
  aurora: { beds: [{ id: 'wind', day: 0.9, night: 1 }, { id: 'highwind', day: 0.25, night: 0.4 }, { id: 'lap', day: 0.4, night: 0.35 }], shots: [{ id: 'ice_creak', every: [9, 24], day: 1, night: 1, send: 0.7, rate: 3 }, { id: 'ice_ping', every: [14, 38], day: 0.8, night: 1, send: 0.9, rate: 4 }, { id: 'chime', every: [16, 40], day: 0.3, night: 0.8, send: 0.8 }] },
  garden: { beds: [{ id: 'brook', day: 0.8, night: 0.8, pan: -0.3 }, { id: 'crickets', day: 0.25, night: 1 }, { id: 'leaves', day: 0.7, night: 0.4 }], shots: [{ id: 'bamboo', every: [11, 19], day: 1, night: 1, send: 0.5, rate: 0.6 }, { id: 'drip_cave', every: [3, 10], day: 0.5, night: 0.6, send: 0.6, rate: 4 }, { id: 'frog', every: [9, 26], day: 0.1, night: 1, send: 0.4, rate: 4 }, { id: 'chime', every: [18, 44], day: 0.8, night: 0.6, send: 0.7 }, { id: 'songbird', every: [10, 26], day: 0.8, night: 0, send: 0.6, rate: 3 }] },
  temple: { beds: [{ id: 'cicadas', day: 1, night: 0.4 }, { id: 'brook', day: 0.8, night: 0.8 }, { id: 'forest', day: 0.5, night: 0.6 }, { id: 'crickets', day: 0, night: 0.7 }], shots: [{ id: 'jungle_bird', every: [4, 13], day: 1, night: 0.2, send: 0.7, rate: 4 }, { id: 'drip_cave', every: [2, 7], day: 0.8, night: 0.8, send: 0.9, rate: 5 }, { id: 'frog', every: [7, 20], day: 0.25, night: 1, send: 0.5, rate: 5 }] },
  oasis: { beds: [{ id: 'desert', day: 1, night: 0.9 }, { id: 'lap', day: 0.4, night: 0.4 }, { id: 'crickets', day: 0, night: 0.55 }], shots: [{ id: 'flap', every: [6, 18], day: 0.9, night: 0.6, send: 0.3 }, { id: 'jackal', every: [35, 80], day: 0, night: 1, send: 0.9, rate: 2 }, { id: 'chime', every: [20, 48], day: 0.6, night: 0.5, send: 0.6 }] },
  raincity: { beds: [{ id: 'rain', day: 1, night: 1 }, { id: 'brook', day: 0.35, night: 0.35 }], shots: [{ id: 'gutter', every: [1.5, 6], day: 1, night: 1, send: 0.4, rate: 5 }, { id: 'tram_far', every: [24, 55], day: 1, night: 0.8, send: 0.8 }] },
  forge: { beds: [{ id: 'bellows', day: 1, night: 1 }], shots: [{ id: 'lava', every: [2, 7], day: 1, night: 1, send: 0.5, rate: 5 }, { id: 'far_anvil', every: [10, 28], day: 0.9, night: 0.9, send: 0.9, rate: 1 }, { id: 'steam', every: [8, 24], day: 0.9, night: 0.9, send: 0.6 }] },
  aquarium: { beds: [{ id: 'underwater', day: 1, night: 1 }], shots: [{ id: 'bubbles', every: [3, 10], day: 1, night: 0.9, send: 0.6, rate: 4 }, { id: 'whale', every: [24, 60], day: 0.7, night: 1, send: 1, rate: 3 }] },
  clouds: { beds: [{ id: 'highwind', day: 1, night: 0.9 }, { id: 'wind', day: 0.3, night: 0.3 }], shots: [{ id: 'flap', every: [6, 16], day: 0.9, night: 0.8, send: 0.4 }, { id: 'chime', every: [12, 30], day: 0.9, night: 0.9, send: 0.8 }, { id: 'rope', every: [12, 30], day: 0.8, night: 0.8, send: 0.4 }, { id: 'songbird', every: [18, 40], day: 0.5, night: 0, send: 0.8, rate: 3 }] },
  workshop: { beds: [{ id: 'room', day: 1, night: 1 }, { id: 'crickets', day: 0, night: 0.3 }], shots: [{ id: 'floorboard', every: [12, 32], day: 0.8, night: 1, send: 0.5, rate: 3 }, { id: 'clock_strike', every: [55, 100], day: 0.8, night: 0.9, send: 0.6 }, { id: 'scratch', every: [22, 60], day: 0.2, night: 0.9, send: 0.4 }] },
  /* the arenas of Night Swarm: night all the way, so `day` is only for the last breath of it */
  'night-meadow': { beds: [{ id: 'crickets', day: 0.3, night: 0.8 }, { id: 'wheat', day: 0.7, night: 0.6 }], shots: [{ id: 'owl', every: [18, 44], day: 0.1, night: 1, send: 0.9, rate: 2 }, { id: 'cowbell', every: [20, 50], day: 0.8, night: 0.4, send: 0.6, rate: 3 }, { id: 'songbird', every: [4, 11], day: 1, night: 0, send: 0.5, rate: 3 }] },
  'night-pines': { beds: [{ id: 'forest', day: 1, night: 0.9 }, { id: 'crickets', day: 0, night: 0.4 }], shots: [{ id: 'owl', every: [12, 30], day: 0.1, night: 1, send: 0.9, rate: 2 }, { id: 'raven', every: [26, 60], day: 1, night: 0.4, send: 0.8, rate: 2 }, { id: 'bough', every: [14, 36], day: 0.8, night: 1, send: 0.6 }] },
  'night-fells': { beds: [{ id: 'highwind', day: 0.6, night: 0.7 }, { id: 'wind', day: 0.7, night: 0.8 }], shots: [{ id: 'ice_creak', every: [12, 30], day: 0.8, night: 1, send: 0.7, rate: 3 }, { id: 'chime', every: [22, 50], day: 0.5, night: 0.7, send: 0.8 }] },
  'night-dunes': { beds: [{ id: 'desert', day: 1, night: 0.9 }, { id: 'crickets', day: 0, night: 0.35 }], shots: [{ id: 'jackal', every: [30, 70], day: 0, night: 1, send: 0.9, rate: 2 }, { id: 'flap', every: [9, 26], day: 0.8, night: 0.6, send: 0.3 }] },
  'night-cinders': { beds: [{ id: 'bellows', day: 1, night: 1 }], shots: [{ id: 'lava', every: [2, 7], day: 1, night: 1, send: 0.5, rate: 5 }, { id: 'steam', every: [10, 28], day: 0.9, night: 0.9, send: 0.6 }] },
  'night-attic': { beds: [{ id: 'room', day: 1, night: 1 }, { id: 'rain', day: 0.1, night: 0.32 }], shots: [{ id: 'floorboard', every: [12, 32], day: 0.8, night: 1, send: 0.5, rate: 3 }, { id: 'clock_strike', every: [60, 110], day: 0.8, night: 0.9, send: 0.6 }, { id: 'scratch', every: [22, 60], day: 0.2, night: 0.9, send: 0.4 }] },
};
export const airOf = (id: SceneId): Air => AIR[id === 'testbed' ? 'cove' : id];

export class Ambience {
  private beds: { use: BedUse; src: AudioBufferSourceNode; g: GainNode }[] = []; private due: number[] = []; private scene: SceneId | null = null; private t = 0; private token = 0;
  constructor(private readonly mix: Mix, private readonly bank: Bank) {}
  setScene(id: SceneId): void {
    if (id === this.scene) return; this.scene = id; const token = ++this.token, now = this.mix.now; for (const b of this.beds) { settle(b.g.gain, now); b.g.gain.setTargetAtTime(0, now, 0.5); b.src.stop(now + 3); } this.beds = []; const a = airOf(id); this.due = a.shots.map((s) => now + 3 + Math.random() * s.every[1] * 0.6);
    this.bank.cancel(6); for (const u of a.beds) { const k = `b:${u.id}`; this.bank.want([k], 6); void this.bank.ready([k], 60000).then(() => { if (token === this.token) this.bed(u); }); }
    this.bank.want(a.shots.flatMap((s) => Array.from({ length: shotVariants(s.id) }, (_, v) => `a:${s.id}:${v}`)), 7);
  }
  private bed(u: BedUse): void {
    const b = this.bank.get(`b:${u.id}`); if (!b) return; const c = this.mix.ctx, src = c.createBufferSource(), g = c.createGain(); src.buffer = b.buf; src.loop = true; g.gain.value = 0; if (u.pan) { const p = c.createStereoPanner(); p.pan.value = u.pan; src.connect(p).connect(g).connect(this.mix.amb); } else src.connect(g).connect(this.mix.amb); src.start(this.mix.now, Math.random() * b.buf.duration); src.onended = () => { g.disconnect(); }; this.beds.push({ use: u, src, g }); this.t = 0;
  }
  update(night: number, dist: number, dt: number): void {
    const now = this.mix.now, near = clamp((46 / Math.max(12, dist)) ** 0.5, 0.75, 1.5); this.t -= dt; if (this.t <= 0) { this.t = 0.4; for (const b of this.beds) b.g.gain.setTargetAtTime((b.use.day + (b.use.night - b.use.day) * smooth01(night)) * near, now, 0.9); }
    if (!this.scene) return; const a = airOf(this.scene); a.shots.forEach((s, i) => {
      if (now < this.due[i]) return; this.due[i] = now + s.every[0] + Math.random() * (s.every[1] - s.every[0]); const g = s.day + (s.night - s.day) * night; if (Math.random() > g * 1.3) return; const b = this.bank.get(`a:${s.id}:${this.mix.variant('a:' + s.id, shotVariants(s.id))}`); if (!b) return;
      const c = this.mix.ctx, p = c.createStereoPanner(), sd = c.createGain(); p.pan.value = (Math.random() * 2 - 1) * 0.85; sd.gain.value = s.send ?? 0.4; p.connect(this.mix.amb); p.connect(sd).connect(this.mix.ambSend); const src = this.mix.shot(p, b, now + 0.02, (0.55 + Math.random() * 0.45) * Math.min(1, g) * near, 2 ** ((Math.random() - 0.5) * (s.rate ?? 1) / 12)); const end = src.onended; src.onended = (e) => { end?.call(src, e); p.disconnect(); sd.disconnect(); };
    });
  }
}
