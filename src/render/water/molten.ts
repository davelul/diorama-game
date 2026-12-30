/** Blackbody-ish ramp shared by lava surfaces and lava falls. t 0..1 ≈ 700…1400 °C, linear HDR. */
export const MOLTEN_GLSL = /* glsl */`
vec3 blackbody(float t){ t = clamp(t,0.0,1.0); float t2 = t*t; return vec3(5.2,0.10,0.0)*t2 + vec3(5.5,2.7,0.10)*t2*t2 + vec3(4.0,5.0,2.4)*t2*t2*t2*t2; }
`;
