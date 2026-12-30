/** Small tiling noise textures shared by the whole pipeline, plus GLSL helpers. All procedural. */
import * as THREE from 'three';

/** 64×64 void-and-cluster blue noise (generated offline by us), one byte per texel. */
const BLUE64 = 'FX+Zr9Elp2Fw8q5Un7jmR4wUMv5M3SrDqetyoVgKl+kmwnsvXojcNGXkITcLRahi9X+gbeMDgFDSog6WGFj9Bd7GTw6MSAWSNyDJjz0EXiewVcoBPIl4Y0QDgv9H4mWIGdBP87EKTKoWkLyk13bqzTzdLPvDNJrGXTz3aMsrnItd9TXsaOB9vdMS4nto7c+B8nTilLXUHOVUzjCM1BQ7t+9bkhjYbcR58kODXimZvgKSdBFSimPxDOMisNuDuz6rbCm+oVfKLf2cXEopxBGlORidI19wEK2a9rgZaKrEfKAycwa8QaDsKVXJCfbgUGkzslu8pR1EtZBwfEgzCPJ2H0aUBHUdsRE/bauH97STUddlw0P3yFE4Jm6RP+8lUgPdR679hV8cOZTZsW88rQ+IHu9B2Oh40BQvwOyjkmJQ6M+z2IXjQ/GJU+gB1hpDci78jQyoLYTs2n4JyVqydZf5YiLUmSvlz38EZiScF3vD+dGegAYpaParTFoCHdfDFKAMWvw4rGSWxXckuzdknuMGsXzeTrsGoWXAS+CgDeYuy4y5DlJqwkqo+rlO7tCRRlknb02UyDubguLTif5srjqKe8IZUSXSBzPdpJDyfsZXvSE9XO92kR4//YkXNdOERBZu6349rBGPcRTfhy1g5zS4peQV/bheCyNuN7NCKVTw3zBo7KVzukr6FmBOzigQ7IZr0ZgWNthatCurd/RnT8GpWDSf2fck6TJcPsCmAXQb2whirjGJUfCkyg9fnYHKciKYAMyADeeda4S1CEB1qjRJovYpq8Xqb8wAl10ftpwF3PIdxwB2V8qxnHodS//Hm3+MOc95Ht2+RJD4u+UHGKhBuEqRO1uNKsI61eWa/ovZGscCf2dGDIRP5NZDx+h6KJFBh7RjlEKEB9f0zo5mrUFT9cBJ7ZkCZHwuHHdKk/TTWfnaIK/V8hhVqyBwUw5ks1mS5VG3+psypBpzLo4QOv1eznFNLd27704rbBE34ScP6B9pDKdxPNLpq1jbM8Fkhw96bOYwZkTHePaSMcm7JfA8dDDWEoojwfJjufmtVWy8ownqFvuiDiCnYJi1g1i9cNKykivbVrYnihTOa6MfPLMtoxaavIYQpNoCYemjRt6CE6C/YD9x3FY7fQ5LhdvMHYAyrYzDO35u4cVB2gjzlKQze1zI/IUQ851MtQPsfOBS7cI5Tgb/cZc3S4gXewWUac37CK6V7qgE0pHpoSYDlEbiU9VoJFzSkDT8GndPyhdH+AY+nhpGwmF0Of+PRsiaB4xfd+nRWbUn7rzRsfk0VawsTnznGyqCabAex1w49WS18hGbe0j0tVQChq+h5yuBZNmL5LRqNKjjCsWBLGATbyf6yx6BqD8a31NqIUBvvtTqIIxBxFvNS/4vRW/gvnmnKnQ9yN8FlxXlwEkjXjluu6wiUxHPgPCRI1TbG6jxudelR6/cK5Vlx32PCqFa44cLnGK33Ww1mg682Z0HihRD0gyNXh+5NKp1K55p1/CM0AOY6sB0Kk4B1HmwaJTQPVaDNGcMi0z3A+sxrvvElisbSXf1E6QB96yKYHjxU7PsmVX9v6PqhPFiQcr4fAq1FVT+NEJhpvmaXr1CMepJD3Qi4ZXxvnA3tp50RhbZOHjvqso6wC9QdNQi5joSKM9/MSBs2i5JD21Q1o0bWDiZxkWn3XsTiMc6HOekFPd9n8H7sQDJF1nkzBLWVr+FY04B3GhXkNeD7pdEf1TJlKZAZMariQB9zZWwJgi86K7dJ4NxHl2Tt+4H2oVxLIvNBVsniWVOez+hIYNiKI7jIqjOjBKz/h8JXrIXvmgLtvtt3Bb4TOO3P1veOPydfm8PTWT16b4uz0wma1ayScNmT7blNtia6yyt/gVIsPE8DvZyL50/ei2icec8J87wMoZKIbyOCTdioBv0dBXFVj0tpc6TBD6gC3bfnKozzv4J35gfcqpECr3QaY/Ydsaiape4Wd7A8lG630fFqotZnt+vBF3seJ3Tceoqv6ePZtDrivkgtFfUiWj7PxnzfhCRJ6g904D4F1iFGzVVmeswGk/QBUQYZSTPgxKTZwP8eRJCctKhOVEnwg2RU4AKRSGzAUrBbH0w5BWuxVqLvWJF6nZX8RFhk8hv8aPitkAKXPh/4HewhuiWBl0469IwT9cjlfQuguKz84VGsMwy7tmE4ppgFdtDm7xLJDWZAOUjobo0hrTDSjDfuCVIfBdvu4mpvzUn/aM6b636n3cciKe5a8VfGsAOahxc3hf/X26uUSl2NvCrDfZxherVelDMcNwW0GcCJOulCzyMX/nJlNwkRhFjkUzHDthJwia2QVziDDjorVKSRabXlTt6ogaZOhP7yaKCVijPXQWmZ/ItrTtblU77n4psVHib0wKrLQ9k78qe59MbWn4wjhVV8cuX931JiQD80Hwwxvgmu03kxdWQumcd1I+3OpbHQhe3Dof2B4DhLEPN27H/FLxq4FCkezhWdQGzbOu69mTjg3EHGGcroNxzJWXtB1BuEoxmLh91WgVC5EwI7Hoe/1ON3Z1IxqQhwat6EjgeR+RYNobzz7cZjvougz6aJaYDyDmjTdWsvxzINqi6PZ6DrujQpvVFiO2pfi7BcGLdsDBtvyVgddUybWEM6VmRxoIqlsUgRJgq2alJvuFTC852RZayKOGMPVrpTJYTV+Ucvl1CAX69DbQ02pv5rRhAoAzTgOc7+RtV5LP3Spq58WOpb+yxdQVbbOkKYSCTrPQ2V9kc7F+8ef8Qb4T20niM2izwmzZV4JdsTxEkWJPM9IpaSacDk69+EI8/hMsdcAUy0AsYS9v8iME+gslz1BRmirb7a4ALNSGczrAtYAmzSGsMyXYh1GEo/c3AZnYAN34gw/EVZsst7L2cAirZOonen1H3jmKiMq1SE/ihNfBGfcIrEJNL0fNoUQSQP+/DJDX+k0209IoVrHk/h/DguFHmK7R1muFTQmvTTPJ4p1f9JUK2fr49zA7x1ZUot1sFnt0f56M+rsGIp+a52RujaJjYqoAXZaLFSeUEohowRaTRmGpE1zYdtoqlJF/GaBjDsXdf1Rws5XghZX1Db+FNjS+xYFJy1gBbGDsoc0iB4097AlfM7DEKbzi6k13Vr4sNYBn9B45c9HsG/hU2tOGORg/plADzaplKuDTnAqwY0cR4/gnKg/Yv33rMmPtdM8oRu+Y7HbdF4YT6VCztbVD3JnTGqoLMoim/3HGW6YUHL6FtzjalVq/aCI3Km8Fig+4kaUCUNxycZo/rVBO/BqyMJfljpHOQXc+YH9h/yQm8fdnoPzFS5Q1JYTzJUatBW/XYUCOHx0GBFv5ZJRpT+jqjDbrYquy/TLcjQ7Fqht7ubptGLofa9iauBWanE0KdIDmSWJ2+IXGy7oefDyd80R6Wt3n5EWfuLcBwp++J2ix0lVlLiBRcegvRpQ/yMqAfPlXWssYGThO9PnnmS7aL8WXMELQC8n7aF2ky1fi6a/DCZA07qtu5HZNN0j16sEe7Es7iMfZuKts++XCCxE3SY7gNehmU72p/nlfFM/NyKd5NqftsSY1dPMaSrRxakAI0S4PmKo5IXXWg4wlj1p4GaeqpfAHEl+iii1kultoIfJEs9OFcONGrLN7+GpHRXAPDeS6GHODPKZv9B1HngUDjpRqvzVad6wPNN7OGFDNY85A8ImGyQx5QtAbC5RlfQf2ox0qEpiJHwgthiUgNoLA9lxfqX6I1tw2pd0W+byu21Jly/whpwhqA/CdW9b1y4BuDyVP8ndSAZM0lOmusuiTgFnAAv2f7j3LsOrfYZyN/91S41UTEc/VUZd4iy6LvCk5fJdxDeTHWP6pukEUilsRMpi7ecw437RF2/4dO7nibVYo86Zwx2RVVmiF6p+8w5MkLbYslBZaBFuqGNY9cGXiLyDaGorbzl1+6C+fKqDv6ZrkEkkfBiajfSJmm1gMzzGm01R9ZtgmCsOLIAVLAco1Gpjb/ruhOyECy0gD0Pt2v9xS77VIgD4hN2xh8YgeBKBJ51/AdaSpavDMexhV/RfkMLfOSRXnxz0FqMvqTQA9gHdp8WRNk3DAfn25QmbpmL0iXagHRY+MqyDmZ8lHStI3mQF2fsdD3lQRt81Zl4cCIpFF9rGTFG1AmpYVeGc6r4LeXK8ydvHKO+l/AKhKB1h+m5H4+rpBzp/prIKQv4hZXqssxhU8MPnvbso09rZgjXuYV0AThNp+N6g/ctO0sgPhTA+1JhDoJqNYPeeKr+1N1zA5Y/C7FRQdXs4W/RHOd7WwN/yJxw+YXTskm63MNuDnIckK7KG34W712R5ltTZ83d2nBG9/0J1ZF7jWLQ8UEOI+8JtWeGut9zhDmYADINiNGmLjej16pm2aECdEx90+QG6H9locS064Jyzkf1wfFItRAj6RdeM+6gpzKXCNroN9h8UlwhV+5M49BJviR2X/1xFR3AjnuJTP8RKVbnHzaa+8vYFLlPX1KLGX/jblZhuMQsvwxBrCVHWoKshjok7gsfakUtQT1TOCh1XWqTWcLr4gY1qFLy4G62B3D6BZAwQGvgtcIpsYgl+upeuATqPZim35Uy21L5TPbUv5zz0z2CkDpjdw5mCJrFVu9MRm5P17gMmf0sxRvC1J3j2i1hypYykgjuHT1WNiIBFQoQHIySL8qGemNE/hBv44tpToShlrLHlJmzXnDr/4Gg/Cf5HcnksZDIYtX4Zit8DcHTf7joBOV7WYyD7NpNbvInvDPkgDtcNM8u6lje6AC5IBjr9mfdsArowzvVS+LSMhrVtD8pRHrrXrQMPhAYijN3akedGPSO3vejkKfFvhHG2GBtSDdq4lenCOBDskmW9RGxCTuM2n9kudEhxvYmuo7H5YDSr5tUgidYL0Dh8MQm38+vpIw860Kwk/vzoTfcJXnEExrVzcU+kffVdbtbrQV9XENlUsAshleuTWpY3MRtt4th2I21YL2POQcpdd5T/VsWtYESoZWHqMpdQFbrC3Trzv9xJ/NerEEwi+VOkuEmzWNV7vi0T5+3nDS9wq/UKR7zbEa6ZkWtimQc0o27bUhMaMZ5rXHbfrZYZa9PSJ9UwaKK3UM7imQaPN1rgj8wSDnzap4KIimUAieI0eB5Cn6WkPydibKR2raVf+xaROR4sSK+HconBA5f68Z5vufx+1nveGURLdQ4jijHIph26ZnUgVB+xpjx/QvwlaVyzeOahcJkadUiQCixIALzSahXkMNUaxlQtOO6EfLMW5NDI5CGKZa1iFkhNMOWMzrKD8RfC7cbJo46hB0i+cSsmEBrNOexOEvuvrjXTMZmEDov3XYgss1Ce9cIboIWIXXtWDcePU0ggL5rBPAckS4f0+yl8futYXB1FmTuTtn/3ffQvAkgTll1G4ePnbzud1Phggv/B1umtu9fadqnvQSlDgewSmwy0tuoT3mmCT/nAHRcflZjBclTQqwIkjXqRwsiL5Oc+WzSg==';

export function makeBlueNoise(): THREE.DataTexture {
  const s = atob(BLUE64), d = new Uint8Array(s.length); for (let i = 0; i < d.length; i++) d[i] = s.charCodeAt(i);
  const t = new THREE.DataTexture(d, 64, 64, THREE.RedFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.NearestFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

/** Deterministic lattice hash → 0..1 */
const h3 = (x: number, y: number, z: number, s: number): number => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const fade = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);

/** Tiling 3D value-fbm (rg = two decorrelated fields) for fog wisps. */
export function makeNoise3D(n = 32): THREE.Data3DTexture {
  const d = new Uint8Array(n * n * n * 2);
  const vn = (x: number, y: number, z: number, p: number, s: number): number => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = fade(x - xi), fy = fade(y - yi), fz = fade(z - zi);
    const g = (a: number, b: number, c: number): number => h3((xi + a) % p, (yi + b) % p, (zi + c) % p, s);
    const l = (a: number, b: number, t: number): number => a + (b - a) * t;
    return l(l(l(g(0, 0, 0), g(1, 0, 0), fx), l(g(0, 1, 0), g(1, 1, 0), fx), fy), l(l(g(0, 0, 1), g(1, 0, 1), fx), l(g(0, 1, 1), g(1, 1, 1), fx), fy), fz);
  };
  let i = 0;
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 2; c++) {
    const u = x / n, v = y / n, w = z / n;
    const f = vn(u * 4, v * 4, w * 4, 4, 1 + c * 9) * 0.55 + vn(u * 8, v * 8, w * 8, 8, 2 + c * 9) * 0.3 + vn(u * 16, v * 16, w * 16, 16, 3 + c * 9) * 0.15;
    d[i++] = Math.max(0, Math.min(255, (f - 0.5) * 1.7 * 255 + 128));
  }
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

/**
 * 256² tiling utility noise, mipmapped. One sampler serves clouds, puddles, shore wobble and fog on the surface shader:
 *   r = soft fbm (clouds, 4 octaves from period 4)   g = fine fbm (period 16)   b = ridged/veiny   a = low-frequency blobs (period 3)
 */
export function makeNoise2D(n = 256): THREE.DataTexture {
  const d = new Uint8Array(n * n * 4);
  const lat = new Map<number, Float32Array>();
  const L = (p: number, s: number): Float32Array => { const k = p * 100 + s; let a = lat.get(k); if (!a) { a = new Float32Array(p * p); for (let i = 0; i < a.length; i++) a[i] = h3(i % p, (i / p) | 0, 7, s); lat.set(k, a); } return a; };
  const vn = (u: number, v: number, p: number, s: number): number => {
    const a = L(p, s), x = u * p, y = v * p, xi = Math.floor(x), yi = Math.floor(y), fx = fade(x - xi), fy = fade(y - yi), x0 = xi % p, x1 = (xi + 1) % p, y0 = (yi % p) * p, y1 = ((yi + 1) % p) * p;
    const t = a[y0 + x0] + (a[y0 + x1] - a[y0 + x0]) * fx, b = a[y1 + x0] + (a[y1 + x1] - a[y1 + x0]) * fx; return t + (b - t) * fy;
  };
  const st = (x: number, k: number): number => Math.max(0, Math.min(1, (x - 0.5) * k + 0.5));
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n;
    const r = vn(u, v, 4, 1) * 0.5 + vn(u, v, 8, 2) * 0.27 + vn(u, v, 16, 3) * 0.15 + vn(u, v, 32, 4) * 0.08;
    const g = vn(u, v, 16, 5) * 0.5 + vn(u, v, 32, 6) * 0.3 + vn(u, v, 64, 7) * 0.2;
    const b = 1 - Math.abs(vn(u, v, 7, 8) * 0.65 + vn(u, v, 15, 9) * 0.35 - 0.5) * 2.6;
    const a = vn(u, v, 3, 10) * 0.7 + vn(u, v, 7, 11) * 0.3;
    d[i++] = st(r, 1.7) * 255; d[i++] = st(g, 1.7) * 255; d[i++] = Math.max(0, b) * 255; d[i++] = st(a, 1.5) * 255;
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

/** Interleaved gradient noise + rotation helpers. */
export const GLSL_IGN = /* glsl */`
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
`;
