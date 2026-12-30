/**
 * How much the picture slides because the camera moves: 0 at rest, 1 in motion. The last pass smooths more while it slides (nothing may tremble) and hardly at all when it stands (everything crisp).
 * Measured in pixels per frame, because that is what trembles: where is the point now that was in the middle of the last picture, and did it come closer. Up within a tenth of a second, down over nearly half a second.
 */
import * as THREE from 'three';

/** pixels per frame where smoothing begins, and where it is complete */
const SLOW = 0.01, FULL = 0.15;
/** seconds to cover 63 % of the way */
const UP = 0.035, DOWN = 0.13;

export class Glide {
  /** 0 at rest … 1 in motion */
  x = 0;
  private z = 0; private th = 0; private mid = new THREE.Vector3(); private v = new THREE.Vector3();
  /** cam: its world matrices are up to date · z = distance of what is looked at · h = height of the picture in pixels */
  update(cam: THREE.PerspectiveCamera, z: number, h: number, dt: number): number {
    const th = Math.tan(cam.fov * Math.PI / 360) / cam.zoom, v = this.v.copy(this.mid).applyMatrix4(cam.matrixWorldInverse); let px = 0;
    if (this.z > 0) {
      if (v.z < 0) px = Math.hypot(v.x, v.y) / -v.z / th * h * 0.5 + Math.abs(Math.log((-v.z * th) / (this.z * this.th))) * h * 0.25;   // sliding, plus growing or shrinking half way to the edge
      if (v.z >= 0 || px > h * 0.2) px = 0;   // a cut to another picture is not a movement
    }
    this.z = z; this.th = th; this.mid.set(0, 0, -z).applyMatrix4(cam.matrixWorld);
    const t = Math.min(1, Math.max(0, (px - SLOW) / (FULL - SLOW))), to = t * t * (3 - 2 * t);
    this.x += (to - this.x) * (1 - Math.exp(-Math.max(0, dt) / (to > this.x ? UP : DOWN))); if (this.x < 0.002 && to === 0) this.x = 0;
    return this.x;
  }
}
