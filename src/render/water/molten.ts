/** Molten rock as flat colours, shared by lava surfaces and lava falls: core, yellow, orange, red, skin. t 0..1, w = softness of the steps. Light of its own, linear HDR. */
export const MOLTEN_GLSL = /* glsl */`
vec3 molten(float t, float w){
  vec3 c = mix(vec3(0.045,0.016,0.022), vec3(0.42,0.025,0.012), smoothstep(0.16-w,0.16+w,t)); c = mix(c, vec3(1.30,0.13,0.010), smoothstep(0.34-w,0.34+w,t)); c = mix(c, vec3(1.75,0.50,0.030), smoothstep(0.55-w,0.55+w,t));
  c = mix(c, vec3(2.05,1.15,0.16), smoothstep(0.76-w,0.76+w,t)); return mix(c, vec3(2.4,2.0,0.95), smoothstep(0.93-w,0.93+w,t));
}
`;
