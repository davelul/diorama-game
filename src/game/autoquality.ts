/** Picks a quality preset. 'auto' starts from a guess about the machine, measures the real frame time, and remembers the verdict. */
import type { Engine } from '@/render/engine';
import type { QualityName } from '@/render/quality';

const ORDER: QualityName[] = ['low', 'medium', 'high', 'ultra']; const KEY = 'vitrine.autoq.v1';
export class AutoQuality {
  private mode: 'auto' | QualityName | null = null; private level: QualityName = 'high'; private bad = 0; private settle = 4;
  constructor(readonly engine: Engine) {}
  set(q: 'auto' | QualityName): void {
    if (q === this.mode) return; this.mode = q; this.engine.autoScale = q === 'auto' || q !== 'ultra'; this.apply(q === 'auto' ? this.guess() : q);
  }
  private apply(q: QualityName): void { this.level = q; this.settle = 5; this.bad = 0; if (this.engine.quality.name !== q) this.engine.setQuality(q); }
  private guess(): QualityName {
    try { const s = localStorage.getItem(KEY) as QualityName | null; if (s && ORDER.includes(s)) return s; } catch { /* no storage */ }
    const gl = this.engine.renderer.getContext(); const ext = gl.getExtension('WEBGL_debug_renderer_info'); const n = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '').toLowerCase();
    if (/swiftshader|llvmpipe|software|basic render/.test(n)) return 'low';
    if (matchMedia('(pointer: coarse)').matches) return /apple gpu|adreno \(tm\) (7[3-9]|8)/.test(n) ? 'medium' : 'low';
    if (/intel|uhd|iris|hd graphics|mali|adreno/.test(n) && !/arc/.test(n)) return 'medium';
    return 'high';
  }
  /** Only ever steps down, and only after several seconds below target with the resolution scaler already exhausted. */
  update(dt: number): void {
    if (this.mode !== 'auto' || document.hidden) return; if ((this.settle -= dt) > 0) return;
    const s = this.engine.stats; const slow = s.fps < 42 && s.scale < 0.72; this.bad = slow ? this.bad + dt : Math.max(0, this.bad - dt * 2);
    if (this.bad > 5) { const i = ORDER.indexOf(this.level); if (i > 0) { this.apply(ORDER[i - 1]); try { localStorage.setItem(KEY, this.level); } catch { /* no storage */ } } else this.settle = 1e9; }
  }
}
