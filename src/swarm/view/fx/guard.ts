import * as THREE from 'three';

/** Places on the picture where a figure stands (x, y, radius in screen heights, how much is left of what would cover it). Nothing of ours is drawn thicker than that over anybody's own figure. */
export const uGuard = { value: Array.from({ length: 4 }, () => new THREE.Vector4(9, 9, 0.01, 1)) };
export const GUARD = /* glsl */`uniform vec4 uGuard[4]; float guard(){ vec2 s = gl_FragCoord.xy / uResolution * 2. - 1.; float a = uResolution.x / uResolution.y, k = 1.; for (int i = 0; i < 4; i++) { vec4 g = uGuard[i]; k = min(k, mix(g.w, 1., smoothstep(.82, 1.12, length((s - g.xy) * vec2(a, 1.)) / g.z))); } return k; }
`;
