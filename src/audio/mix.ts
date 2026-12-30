/** The desk: buses, one room, gentle glue, a limiter that should almost never have to work. */
import { clamp, db } from './dsp/core';
import type { Bank, Baked } from './bank';
import { INST, type InstId } from './dsp/instruments';
import type { PercId } from './dsp/perc';
import { PERC } from './dsp/perc';
import type { RoomId } from './scores/types';

export interface Volumes { master: number; music: number; sfx: number; ambience: number }
/** The settings page's defaults are the levels the mix was made at. */
export const NOMINAL: Volumes = { master: 0.8, music: 0.7, sfx: 0.9, ambience: 0.8 };
const taper = (v: number, ref: number): number => (clamp(v, 0, 1) / ref) ** 2;
/** Let go of whatever was planned for a knob and hold it where it is. A plain cancel in the middle of a linear ramp throws the knob back to where the ramp began: a click.
    Not every browser can hold, and Firefox does not even say truthfully where the knob is. So whatever may be cancelled moves by setTargetAtTime, which a plain cancel leaves in peace; linear ramps are for a note's own attack. */
export function settle(p: AudioParam, t: number): void { const q = p as AudioParam & { cancelAndHoldAtTime?: (t: number) => unknown }; if (q.cancelAndHoldAtTime) q.cancelAndHoldAtTime(t); else p.cancelScheduledValues(t); }
export interface Channel { in: GainNode; pan: StereoPannerNode; send: GainNode }

export class Mix {
  readonly master: GainNode; readonly music: GainNode; readonly sting: GainNode; readonly sfx: GainNode; /** arrows, small deaths, footsteps: steps aside for anything that matters */ readonly chat: GainNode; readonly amb: GainNode; readonly musicSend: GainNode; readonly sfxSend: GainNode; readonly ambSend: GainNode;
  readonly duckMusic: GainNode; readonly duckAmb: GainNode; readonly veil: BiquadFilterNode; readonly out: AudioNode; private musicVol: GainNode; private sfxVol: GainNode; private ambVol: GainNode; private rooms: { conv: ConvolverNode; g: GainNode; wet: number; id: RoomId } | null = null; private roomIn: GainNode; private vol: Volumes = { ...NOMINAL }; private mute = false; private duckEnd = 0;
  constructor(readonly ctx: BaseAudioContext, readonly bank: Bank) {
    const G = (g = 1): GainNode => { const n = ctx.createGain(); n.gain.value = g; return n; };
    this.master = G(0); this.musicVol = G(); this.sfxVol = G(); this.ambVol = G(); this.music = G(); this.sting = G(); this.sfx = G(); this.chat = G(); this.chat.connect(this.sfx); this.amb = G(); this.duckMusic = G(); this.duckAmb = G(); this.musicSend = G(); this.sfxSend = G(); this.roomIn = G();
    this.veil = ctx.createBiquadFilter(); this.veil.type = 'lowpass'; this.veil.frequency.value = 20000; this.veil.Q.value = 0.5;
    // leave the middle of the table to the effects, and let some light in at the top
    const warm = ctx.createBiquadFilter(), air = ctx.createBiquadFilter(), room = ctx.createBiquadFilter(); room.type = 'peaking'; room.frequency.value = 390; room.Q.value = 0.8; room.gain.value = -2.6; warm.type = 'lowshelf'; warm.frequency.value = 95; warm.gain.value = -1.8; air.type = 'highshelf'; air.frequency.value = 3600; air.gain.value = 4.5; this.music.connect(warm).connect(room).connect(air).connect(this.duckMusic).connect(this.veil).connect(this.musicVol); this.sting.connect(this.musicVol); this.musicVol.connect(this.master); this.sfx.connect(this.sfxVol).connect(this.master); this.amb.connect(this.duckAmb).connect(this.ambVol).connect(this.master);
    // sends obey the same faders as their dry signals
    const mS = G(), sS = G(), aS = G(); this.ambSend = G(); this.musicSend.connect(mS).connect(this.roomIn); this.sfxSend.connect(sS).connect(this.roomIn); this.ambSend.connect(aS).connect(this.roomIn); this.sends = [mS, sS, aS];
    const lowcut = ctx.createBiquadFilter(); lowcut.type = 'highpass'; lowcut.frequency.value = 170; lowcut.Q.value = 0.5; this.roomIn.connect(lowcut); this.roomBus = lowcut;
    const rumble = ctx.createBiquadFilter(); rumble.type = 'highpass'; rumble.frequency.value = 30; rumble.Q.value = 0.6;
    const glue = ctx.createDynamicsCompressor(); glue.threshold.value = -20; glue.knee.value = 14; glue.ratio.value = 2; glue.attack.value = 0.02; glue.release.value = 0.24;
    const trim = G(db(-2.2)); const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -5; lim.knee.value = 4; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.16; /* it looks 6 ms ahead: faster than this only bends the bass */
    const clip = ctx.createWaveShaper(); const n = 2049, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x), k = 0.72; c[i] = Math.sign(x) * (a < k ? a : k + (0.955 - k) * Math.tanh((a - k) / (0.955 - k))) ; } clip.curve = c;
    this.master.connect(rumble).connect(glue).connect(trim).connect(lim).connect(G(db(-2.9))).connect(clip); this.lid = G(); clip.connect(this.lid).connect(ctx.destination); this.out = clip; this.meters = [glue, lim];
  }
  private readonly lid: GainNode;
  /** Before the browser puts the sound card to sleep, and after it has woken: a wave cut off half way up is a click. */
  curtain(open: boolean): void { const t = this.now; settle(this.lid.gain, t); this.lid.gain.setTargetAtTime(open ? 1 : 0, t, open ? 0.06 : 0.02); }
  private sends: GainNode[]; private roomBus: AudioNode; readonly meters: DynamicsCompressorNode[];
  get now(): number { return this.ctx.currentTime; }
  setVolumes(v: Partial<Volumes>, muted: boolean, first = false): void {
    Object.assign(this.vol, v); this.mute = muted; const t = this.now, V = this.vol, to = (p: AudioParam, g: number): void => { settle(p, t); if (first && p !== this.master.gain) p.value = g; else p.setTargetAtTime(g, t, first ? 0.2 : 0.04); };
    to(this.master.gain, this.mute ? 0 : taper(V.master, NOMINAL.master)); const m = 0.84 * taper(V.music, NOMINAL.music), s = 1.12 * taper(V.sfx, NOMINAL.sfx); to(this.musicVol.gain, m); to(this.sends[0].gain, m); to(this.sfxVol.gain, s); to(this.sends[1].gain, s); const a = taper(V.ambience, NOMINAL.ambience); to(this.ambVol.gain, a); to(this.sends[2].gain, a);
  }
  /** Move the diorama into another room. */
  async room(id: RoomId, wet: number): Promise<void> {
    if (this.rooms?.id === id) { this.rooms.wet = wet; this.rooms.g.gain.setTargetAtTime(wet, this.now, 0.4); return; }
    const key = `i:${id}`; this.bank.want([key], 0); await this.bank.ready([key]); const b = this.bank.get(key); if (!b) return; const old = this.rooms; if (old?.id === id) return;
    if (b.buf.sampleRate !== this.ctx.sampleRate) return; const conv = this.ctx.createConvolver(); conv.normalize = false; conv.buffer = b.buf; const g = this.ctx.createGain(); g.gain.value = 0; this.roomBus.connect(conv).connect(g).connect(this.master); g.gain.setTargetAtTime(wet, this.now, 0.3); this.rooms = { conv, g, wet, id };
    if (old) { old.g.gain.setTargetAtTime(0, this.now, 0.4); setTimeout(() => { this.roomBus.disconnect(old.conv); old.g.disconnect(); }, 2600); }
  }
  /** Lean the music (and air) back for a moment. */
  duck(depthDb: number, hold: number, release = 1.2, attack = 0.05): void {
    const t = this.now, g = this.duckMusic.gain; if (t < this.duckEnd && g.value < db(depthDb)) return; this.duckEnd = t + hold; for (const [p, k] of [[g, 1], [this.duckAmb.gain, 0.5]] as const) { settle(p, t); p.setTargetAtTime(db(depthDb * k), t, attack); p.setTargetAtTime(1, t + hold, release / 3); }
  }
  private hushEnd = 0;
  /** The crowd falls silent for a moment, so that one thing can be heard. */
  hush(depthDb: number, hold: number): void { const t = this.now, g = this.chat.gain, to = db(depthDb); if (t + hold < this.hushEnd && g.value <= to * 1.05) return; this.hushEnd = t + hold; settle(g, t); g.setTargetAtTime(to, t, 0.012); g.setTargetAtTime(1, t + hold, 0.16); }
  /** Paused: the music goes on behind the glass. `ajar`: only the cards are on the table, the feet keep going. */
  glass(on: boolean | 'ajar'): void { const t = this.now, half = on === 'ajar'; settle(this.veil.frequency, t); this.veil.frequency.setTargetAtTime(half ? 2400 : on ? 900 : 20000, t, on ? 0.12 : 0.3); this.music.gain.setTargetAtTime(half ? 0.74 : on ? 0.6 : 1, t, 0.2); this.amb.gain.setTargetAtTime(on ? 0.5 : 1, t, 0.3); }

  channel(out: AudioNode, sendTo: AudioNode, pan = 0, send = 0.2): Channel { const c = this.ctx, i = c.createGain(), p = c.createStereoPanner(), s = c.createGain(); p.pan.value = pan; s.gain.value = send; i.connect(p).connect(out); p.connect(s).connect(sendTo); return { in: i, pan: p, send: s }; }
  playing = 0;
  /** One performed note of a baked instrument. Returns false when it has not been baked yet. `loud` = level of the bus it goes to: quiet notes may stop ringing sooner. */
  note(out: AudioNode, inst: InstId, midi: number, t: number, dur: number, vel: number, det = 0, loud = 0.7): boolean {
    const m = INST[inst], z = this.bank.note(inst, midi); if (!z) return false; const now = this.now; let off = 0; if (t < now) { if (!m.hold && now - t > 0.09) return true; off = 0; t = now; }
    const rate = z.rate * 2 ** (det / 1200), g = vel ** 1.25, peakT = Math.max(0.0015, m.a * (m.a > 0.2 ? 1 : 0.8 + 0.6 * (1 - vel))); const ends = m.hold || m.damp ? t + Math.max(dur, 0.04) : Infinity;
    const src = this.ctx.createBufferSource(), amp = this.ctx.createGain(); src.buffer = z.b.buf; src.playbackRate.value = rate; let life = z.b.buf.duration / rate; if (!m.hold) life *= clamp((50 + 20 * Math.log10(g * loud + 1e-4)) / 46, 0.3, 1); if (z.b.loop && m.hold) { src.loop = true; src.loopStart = z.b.loop[0]; src.loopEnd = z.b.loop[1]; life = Infinity; if (m.a >= 0.35) off = Math.random() * (z.b.loop[1] - z.b.loop[0]); }
    const a = amp.gain; if (m.a > 0) { a.value = 0 /* or the first sample slips through at full height, before the clock reaches t */; a.setValueAtTime(0, t); a.linearRampToValueAtTime(g, t + Math.min(peakT, Math.max(0.01, dur * 0.8))); } else a.value = g;
    let stop = t + life; const cutShort = life < z.b.buf.duration / rate - 0.001; if (ends < stop) { a.setTargetAtTime(0, ends, m.r / 4); if (stop >= ends + m.r * 1.7) stop = ends + m.r * 1.7; else if (cutShort) { stop = Math.max(stop, ends + 0.12); a.setTargetAtTime(0, stop - 0.12, 0.02); } } else if (cutShort) a.setTargetAtTime(0, stop - 0.12, 0.02);
    let tail: AudioNode = src; const f0 = 440 * 2 ** ((midi - 69) / 12), cut = m.touch ? Math.max(f0 * 2.6, 18000 * 2 ** (-(1 - vel) * m.touch * 3.6)) : 2e4; if (cut < 9500) { const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = 0.45; src.connect(f); tail = f; }
    tail.connect(amp).connect(out); src.start(t, off); if (stop < Infinity) src.stop(stop + 0.02); this.until = stop; this.playing++; src.onended = () => { this.playing--; amp.disconnect(); }; return true;
  }
  /** when the last note will have rung out */ until = 0;
  private rr = new Map<string, number>();
  /** Never the same stroke twice in a row. */
  variant(id: string, n: number): number { if (n < 2) return 0; const last = this.rr.get(id) ?? -1; let v = Math.floor(Math.random() * (n - 1)); if (v >= last && last >= 0) v++; v %= n; this.rr.set(id, v); return v; }
  hit(out: AudioNode, perc: PercId, t: number, vel: number): void {
    const b = this.bank.get(`p:${perc}:${this.variant(perc, PERC[perc].n)}`) ?? this.bank.get(`p:${perc}:0`); if (!b) return; const now = this.now; if (t < now) { if (now - t > 0.08) return; t = now; } this.shot(out, b, t, vel ** 1.4, 1 + (Math.random() - 0.5) * 0.02, vel < 0.55 ? 2600 + 14000 * vel : 0);
  }
  shot(out: AudioNode, b: Baked, t: number, g: number, rate = 1, cut = 0): AudioBufferSourceNode { const s = this.ctx.createBufferSource(), a = this.ctx.createGain(); s.buffer = b.buf; s.playbackRate.value = rate; a.gain.value = g; if (cut) { const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = 0.5; s.connect(f).connect(a).connect(out); } else s.connect(a).connect(out); s.start(t); s.onended = () => { a.disconnect(); }; return s; }
}
