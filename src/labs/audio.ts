/**
 * Listening room: `/?lab=audio`. Pick a diorama, set the state of play by hand, and press everything.
 * (Offline renders and measurements: tools/audio-render.mjs)
 */
import type { LabFactory } from './index';
import { AudioEngine } from '@/audio';
import type { Mode } from '@/audio/scores/types';
import type { SceneId } from '@/audio/music';
import { SFX } from '@/audio/dsp/sfx';
import { SCORES } from '@/audio/scores';
import { INST, type InstId } from '@/audio/dsp/instruments';
import { PERC, type PercId } from '@/audio/dsp/perc';

const GROUPS: [string, RegExp][] = [['Bows', /^(bow_|hit_)/], ['Heroes', /^(dash|hero_|revive|step|q_|r_)/], ['Towers', /^(watch|long_|pin_|thimble|bead|iron|globe|frost_b|lens|leyden|static|lav|moth|toy|nut|drum|money|magnet|rain|thorn|web|spit)/], ['Pests', /^(die_|split|shield|spawn|boss_|mouse|squeak|chew)/], ['Coins and carpentry', /^(coin|hammer|built|ratchet|sell|broke|jam)/], ['Lamp and mechanisms', /^(lamp|heart|mech)/], ['Beds that follow the state', /^loop_/], ['Interface', /^ui_/]];
const lab: LabFactory = (_e, p) => {
  const en = new AudioEngine(), root = document.getElementById('ui')!, box = document.createElement('div'); (window as unknown as { __audio: AudioEngine }).__audio = en; let scene: SceneId = (p.get('level') as SceneId) || 'cove', mode: Mode = 'build', intensity = 0.4, night = 0;
  box.innerHTML = `<style>.al{position:absolute;inset:0;overflow:auto;pointer-events:auto;background:#1a201c;color:#e9dfc8;font:15px/1.45 'Familjen Grotesk',system-ui,sans-serif;padding:28px 34px;box-sizing:border-box}.al h1{font:600 26px Besley,Georgia,serif;margin:0 0 2px}.al h2{font:600 15px Besley,Georgia,serif;margin:22px 0 7px;color:#d9b25f}.al p{margin:0 0 6px;color:#b9b09a}.al button{font:inherit;font-size:13.5px;margin:0 5px 6px 0;padding:5px 11px;border:1px solid #4c554b;border-radius:5px;background:#252d28;color:inherit;cursor:pointer}.al button:hover{background:#313b34}.al button[aria-pressed=true]{background:#d9b25f;color:#1a201c;border-color:#d9b25f}.al label{display:inline-flex;gap:8px;align-items:center;margin-right:22px;color:#b9b09a}.al pre{font:12.5px/1.5 ui-monospace,monospace;color:#b9b09a;margin:10px 0 0;white-space:pre-wrap}.al meter{width:220px}</style><div class="al"><h1>Listening room</h1><p>Click once to wake the sound. Every button plays through the real engine.</p><div id="alb"></div></div>`; root.append(box); const body = box.querySelector<HTMLDivElement>('#alb')!;
  const section = (title: string): HTMLDivElement => { const h = document.createElement('h2'), d = document.createElement('div'); h.textContent = title; body.append(h, d); return d; }; const btn = (to: HTMLElement, text: string, f: (b: HTMLButtonElement) => void): HTMLButtonElement => { const b = document.createElement('button'); b.textContent = text; b.onclick = () => { void en.init().then(() => f(b)); }; to.append(b); return b; };
  const choose = <T extends string>(to: HTMLElement, items: readonly (readonly [T, string])[], now: T, f: (v: T) => void): void => { const all = items.map(([v, t]) => { const b = btn(to, t, () => { all.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); f(v); }); b.setAttribute('aria-pressed', String(v === now)); return b; }); };
  const slide = (to: HTMLElement, text: string, v: number, f: (v: number) => void): void => { const l = document.createElement('label'), i = document.createElement('input'); i.type = 'range'; i.min = '0'; i.max = '1'; i.step = '0.01'; i.value = String(v); i.oninput = () => { f(Number(i.value)); }; l.append(text, i); to.append(l); };
  const s1 = section('Diorama'); choose(s1, Object.values(SCORES).map((s) => [s.id as SceneId, s.id === 'menu' ? 'Vitrine (menu)' : s.title] as const), scene, (v) => { scene = v; en.setScene(v); });
  const s2 = section('State of play'); choose(s2, [['build', 'Build'], ['wave', 'Wave'], ['boss', 'Boss'], ['draft', 'Draft']] as const, mode, (v) => { mode = v; }); s2.append(document.createElement('br')); slide(s2, 'Intensity', intensity, (v) => { intensity = v; }); slide(s2, 'Night', night, (v) => { night = v; });
  const s3 = section('Moments'); const M = (): NonNullable<AudioEngine['music']> => en.music!; btn(s3, 'Wave horn', () => { M().waveHorn(false); }); btn(s3, 'Wave horn, boss', () => { M().waveHorn(true); }); btn(s3, 'Wave clear', () => { M().waveClear(false); }); btn(s3, 'Wave clear, perfect', () => { M().waveClear(true); }); btn(s3, 'Draft', () => { M().draft(); }); btn(s3, 'Upgrade chime', () => { M().chime(5); }); btn(s3, 'Victory', () => { M().victory(); }); btn(s3, 'Defeat', () => { M().defeat(); });
  btn(s3, 'Coin streak', () => { let n = 0; const t = setInterval(() => { en.onEvents([{ e: 'pickup', kind: n % 7 === 6 ? 'bigcoin' : 'coin', x: 0, z: 0, value: 1, by: 0 }], {} as never, [0]); if (++n > 18) clearInterval(t); }, 105); }); for (const [k, t] of [['', 'Music box'], ['a', 'Waltz'], ['b', 'Lullaby']] as const) btn(s3, t, () => { M().phrase(k, en.mix!.sfx); }); [0, 1, 2].forEach((n) => btn(s3, `Star ${n + 1}`, () => { en.ui('star', n); }));
  for (const [title, re] of GROUPS) { const d = section(title); for (const id of Object.keys(SFX).filter((k) => re.test(k))) btn(d, id.replace(/^(ui|loop|mech|boss|die|hit|bow)_/, '').replace(/_/g, ' '), () => { en.fx!.play(id, { prio: 3 }); }); }
  const s4 = section('Orchestra, up its range'); for (const id of Object.keys(INST) as InstId[]) btn(s4, id, () => { const m = INST[id], t = en.mix!.now + 0.05; for (let i = 0, n = m.lo + 5; n < m.hi - 2; n += 5, i++) M().play(id, n, t + i * 0.3, 0.32, 0.55 + 0.4 * (i % 2)); }); const s5 = section('Drawer of percussion'); for (const id of Object.keys(PERC) as PercId[]) btn(s5, id.replace('_', ' '), () => { [0.5, 0.75, 1].forEach((v, i) => { en.mix!.hit(en.mix!.sfx, id, en.mix!.now + 0.05 + i * 0.28, v); }); });
  const s6 = section('Faders'); for (const k of ['master', 'music', 'sfx', 'ambience'] as const) slide(s6, k, { master: 0.8, music: 0.7, sfx: 0.9, ambience: 0.8 }[k], (v) => { en.setVolumes({ [k]: v }); }); btn(s6, 'Mute', (b) => { en.muted = !en.muted; b.setAttribute('aria-pressed', String(en.muted)); }); const meter = document.createElement('meter'); meter.min = 0; meter.max = 1; s6.append(meter); const pre = document.createElement('pre'); body.append(pre);
  en.setScene(scene); let an: AnalyserNode | null = null, buf: Float32Array<ArrayBuffer>, acc = 0; const wake = (): void => { void en.init(); }; box.addEventListener('pointerdown', wake, { once: true });
  return {
    update(dt) {
      if (!en.mix) return; if (!an) { an = en.mix.ctx.createAnalyser(); an.fftSize = 2048; en.mix.out.connect(an); buf = new Float32Array(2048); } en.music!.update({ mode, intensity, night }); en.air!.update(night, 46, dt);
      acc += dt; if (acc < 0.1) return; acc = 0; an.getFloatTimeDomainData(buf); let e = 0; for (const v of buf) e += v * v; const rms = Math.sqrt(e / buf.length); meter.value = Math.min(1, rms * 3); const d = (en.music as unknown as { deck: { bars: { t: number; bar: { section: string; barInSection: number; chords: { name: string }[] } }[] } | null }).deck, b = d?.bars.filter((q) => q.t <= en.mix!.now).pop()?.bar;
      pre.textContent = `${(20 * Math.log10(rms + 1e-6)).toFixed(1)} dBFS   notes ${en.mix.playing}   bank ${(en.bank!.bytes / 1e6).toFixed(0)} MB, ${en.bank!.pending} to bake   ${b ? `section ${b.section} bar ${b.barInSection + 1}: ${b.chords.map((c) => c.name).join(' ')}` : 'waiting for the instruments'}`;
    },
    dispose() { box.remove(); },
  };
};
export default lab;
