import { Color, Vector2, Vector3, Vector4 } from 'three';

export const POOL_COUNT = 4;
export const SHADOW_COUNT = 12;

/** Uniforms shared by every material, so one update re-themes the whole scene. */
export const shared = {
  uTime: { value: 0 },
  uTheme: { value: 0 },
  uResolution: { value: new Vector2(1, 1) },
  uKeyDir: { value: new Vector3(-0.35, 0.75, 0.55).normalize() },
  uFillDir: { value: new Vector3(0.75, 0.25, 0.35).normalize() },
  /** xyz position, w radius */
  uPools: { value: Array.from({ length: POOL_COUNT }, () => new Vector4(0, -50, 0, 0.001)) },
  uPoolColors: { value: Array.from({ length: POOL_COUNT }, () => new Color(0, 0, 0)) },
  uFogColor: { value: new Color('#0a0a0a') },
  /** near, far */
  uFog: { value: new Vector2(10, 24) },
  uSceneFade: { value: 1 },
  /** Depth of field focus distance and range, so shading can simplify what will be blurred. */
  uFocus: { value: new Vector2(9, 4) },
};

export const PALETTE = {
  dark: { bg: '#050505', fill: '#030303', ink: '#8e8e8e', outline: '#f2f2f0', floor: '#0b0b0b', wall: '#070707' },
  light: { bg: '#e9e9e7', fill: '#f5f5f3', ink: '#555555', outline: '#1e1e1e', floor: '#e2e2df', wall: '#e6e6e3' },
};

export const GLSL_COMMON = /* glsl */ `
  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * .1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float noise2(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1, 0)), u.x),
               mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise2(p); p *= 2.03; a *= 0.5; }
    return v;
  }
  vec3 applyFog(vec3 col, vec3 worldPos, vec3 fogColor, vec2 fog) {
    float d = length(cameraPosition - worldPos);
    return mix(col, fogColor, smoothstep(fog.x, fog.y, d));
  }
`;
