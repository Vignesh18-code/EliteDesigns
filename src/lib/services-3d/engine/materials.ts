import { AdditiveBlending, Color, DoubleSide, FrontSide, ShaderMaterial, Texture, Vector2, Vector3 } from 'three';
import { GLSL_COMMON, PALETTE, POOL_COUNT, shared } from './shared';

const POOLS_GLSL = /* glsl */ `
  uniform vec4 uPools[${POOL_COUNT}];
  uniform vec3 uPoolColors[${POOL_COUNT}];
`;

export interface SketchOptions {
  hatchScale?: number;
  /**
   * Weight of each pen layer: x = diagonal hatch clusters, y = horizontal dash rows,
   * z = loose contour scribbles.
   */
  mix?: [number, number, number];
  /** Multiplies the light that reveals the pen layers. */
  inkGain?: number;
  side?: typeof FrontSide | typeof DoubleSide;
}

/**
 * Near-black body with sparse grey pen hatching revealed by the light (dark theme),
 * or a white body with graphite hatching in the shadows (light theme).
 * The white contour lines come from the screen-space pen pass in `lines.ts`.
 */
export const createSketchMaterial = (hatch: Texture, opts: SketchOptions = {}) =>
  new ShaderMaterial({
    side: opts.side ?? FrontSide,
    uniforms: {
      ...shared,
      uHatch: { value: hatch },
      uHatchScale: { value: opts.hatchScale ?? 0.4 },
      uMix: { value: new Vector3(...(opts.mix ?? [0.7, 0.2, 0.25])) },
      uInkGain: { value: opts.inkGain ?? 1 },
      uFillDark: { value: new Color(PALETTE.dark.fill) },
      uFillLight: { value: new Color(PALETTE.light.fill) },
      uInkDark: { value: new Color(PALETTE.dark.ink) },
      uInkLight: { value: new Color(PALETTE.light.ink) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uHatch;
      uniform float uHatchScale, uInkGain, uTheme, uSceneFade;
      uniform vec2 uFocus;
      uniform vec3 uMix, uFillDark, uFillLight, uInkDark, uInkLight;
      uniform vec3 uKeyDir, uFillDir, uFogColor;
      uniform vec2 uFog;
      ${POOLS_GLSL}
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      ${GLSL_COMMON}

      vec3 triplanar(vec3 p, vec3 n) {
        vec3 w = pow(abs(n), vec3(6.0));
        w /= (w.x + w.y + w.z);
        vec3 x = texture2D(uHatch, p.zy * uHatchScale).rgb;
        vec3 y = texture2D(uHatch, p.xz * uHatchScale + 0.37).rgb;
        vec3 z = texture2D(uHatch, p.xy * uHatchScale + 0.71).rgb;
        return x * w.x + y * w.y + z * w.z;
      }

      void main() {
        vec3 N = normalize(vWorldNormal);
        if (!gl_FrontFacing) N = -N;
        vec3 V = normalize(cameraPosition - vWorldPos);

        float key = max(dot(N, uKeyDir), 0.0);
        float fillL = max(dot(N, uFillDir), 0.0);
        float rim = pow(1.0 - max(dot(N, V), 0.0), 2.5);

        vec3 pool = vec3(0.0);
        for (int i = 0; i < ${POOL_COUNT}; i++) {
          vec3 d = uPools[i].xyz - vWorldPos;
          float dist = length(d);
          float att = 1.0 - smoothstep(0.0, uPools[i].w, dist);
          pool += uPoolColors[i] * att * att * max(dot(N, d / max(dist, 1e-3)), 0.0);
        }
        float poolLum = dot(pool, vec3(0.3333));

        float light = (key * 0.7 + fillL * 0.3 + rim * 0.45 + poolLum * 0.5) * uInkGain;
        // Patchy, like a hand that shaded some areas and skipped others.
        light += (fbm(vWorldPos.xy * 1.7 + vWorldPos.z * 0.8) - 0.5) * 0.55;

        vec3 h = triplanar(vWorldPos, N);

        float inkDark = h.r * smoothstep(0.32, 0.72, light) * uMix.x
                      + h.g * smoothstep(0.18, 0.55, light) * uMix.y
                      + h.b * smoothstep(0.45, 0.85, light) * uMix.z;
        float shade = 1.0 - clamp(light, 0.0, 1.0);
        float inkLight = h.r * smoothstep(0.25, 0.6, shade) * uMix.x
                       + h.g * smoothstep(0.15, 0.5, shade) * uMix.y
                       + h.b * smoothstep(0.35, 0.75, shade) * uMix.z;
        float ink = clamp(mix(inkDark, inkLight, uTheme), 0.0, 1.0);
        // Out-of-focus foreground blurs lines into grey, so thin them out.
        float camDist = length(cameraPosition - vWorldPos);
        // Anything the lens will blur reads as a clean black shape, as in the reference.
        // In the light theme the soft graphite is what gives blurred figures their form, so keep it.
        float simplify = max(1.0 - smoothstep(4.5, 7.5, camDist),
                             smoothstep(uFocus.y * 0.55, uFocus.y * 1.2, abs(camDist - uFocus.x)));
        ink *= 1.0 - simplify * 0.85 * (1.0 - uTheme);

        vec3 fill = mix(uFillDark, uFillLight, uTheme);
        vec3 inkCol = mix(uInkDark, uInkLight, uTheme);
        vec3 col = mix(fill, inkCol, ink);
        // A faint wash of the coloured pools, like light catching black cloth.
        col += pool * mix(0.035, 0.0, uTheme);

        col = applyFog(col, vWorldPos, uFogColor, uFog);
        gl_FragColor = vec4(col * uSceneFade + uFogColor * (1.0 - uSceneFade), 1.0);
      }
    `,
  });

/**
 * A dark silhouette lit only at its edges, for a figure standing inside a light source
 * (the person in the Digital Tech globe).
 */
export const createSilhouetteMaterial = (rim: Color | string) =>
  new ShaderMaterial({
    uniforms: {
      ...shared,
      uRim: { value: new Color(rim) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uRim, uFogColor;
      uniform vec2 uFog;
      uniform float uSceneFade;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      ${GLSL_COMMON}
      void main() {
        vec3 N = normalize(vWorldNormal);
        if (!gl_FrontFacing) N = -N;
        vec3 V = normalize(cameraPosition - vWorldPos);
        float rim = pow(1.0 - max(dot(N, V), 0.0), 2.4);
        vec3 col = vec3(0.01) + uRim * (rim * 0.6 + max(N.y, 0.0) * 0.04);
        col = applyFog(col, vWorldPos, uFogColor, uFog);
        gl_FragColor = vec4(col * uSceneFade + uFogColor * (1.0 - uSceneFade), 1.0);
      }
    `,
  });

export interface ScreenOptions {
  brightness?: number;
  /** Plane width / height, used to "object-fit: cover" the texture. */
  aspect?: number;
  textureAspect?: number;
  flicker?: number;
  scanlines?: number;
  transparent?: boolean;
}

/** A projected image: slightly lifted blacks and softened colour, as in the reference. */
export const createScreenMaterial = (map: Texture, opts: ScreenOptions = {}) => {
  const planeAspect = opts.aspect ?? 16 / 9;
  const texAspect = opts.textureAspect ?? planeAspect;
  const cover = new Vector2(1, 1);
  if (texAspect > planeAspect) cover.x = planeAspect / texAspect;
  else cover.y = texAspect / planeAspect;

  return new ShaderMaterial({
    side: DoubleSide,
    transparent: opts.transparent ?? false,
    uniforms: {
      ...shared,
      map: { value: map },
      uCover: { value: cover },
      uBrightness: { value: opts.brightness ?? 1.35 },
      uFlicker: { value: opts.flicker ?? 0.03 },
      uScan: { value: opts.scanlines ?? 0.0 },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      uniform vec2 uCover, uFog;
      uniform float uBrightness, uFlicker, uScan, uTime, uTheme, uOpacity, uSceneFade;
      uniform vec3 uFogColor;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      ${GLSL_COMMON}
      void main() {
        vec2 uv = (vUv - 0.5) * uCover + 0.5;
        vec4 tex = texture2D(map, uv);
        vec3 c = tex.rgb;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(l), c, 0.82);
        c = c * 0.92 + 0.025;
        float edge = smoothstep(0.0, 0.03, vUv.x) * smoothstep(1.0, 0.97, vUv.x)
                   * smoothstep(0.0, 0.03, vUv.y) * smoothstep(1.0, 0.97, vUv.y);
        c *= mix(0.55, 1.0, edge);
        c *= 1.0 - uScan + uScan * sin(vUv.y * 700.0 - uTime * 6.0);
        c *= 1.0 + uFlicker * (noise2(vec2(uTime * 9.0, vWorldPos.x * 3.0)) - 0.5);
        c *= mix(uBrightness, 1.0, uTheme);
        c = applyFog(c, vWorldPos, uFogColor, uFog * vec2(1.0, 1.25));
        gl_FragColor = vec4(c * uSceneFade + uFogColor * (1.0 - uSceneFade), tex.a * uOpacity);
      }
    `,
  });
};

export interface GlowOptions {
  color: Color | string;
  intensity?: number;
  /** 0 = soft radial blob, 1 = soft-edged rectangle (light panels). */
  shape?: 0 | 1;
  softness?: number;
}

/** Additive light used for screen halos, softbox diffusers and floor glows. */
export const createGlowMaterial = (opts: GlowOptions) =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    uniforms: {
      ...shared,
      uColor: { value: new Color(opts.color) },
      uIntensity: { value: opts.intensity ?? 1 },
      uShape: { value: opts.shape ?? 0 },
      uSoft: { value: opts.softness ?? 0.5 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor, uFogColor;
      uniform float uIntensity, uShape, uSoft, uTheme, uSceneFade;
      uniform vec2 uFog;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vec2 p = vUv - 0.5;
        float radial = 1.0 - smoothstep(0.0, 0.5, length(p));
        radial = pow(radial, 1.0 + uSoft * 2.0);
        vec2 q = abs(p) * 2.0;
        float rect = (1.0 - smoothstep(1.0 - uSoft, 1.0, q.x)) * (1.0 - smoothstep(1.0 - uSoft, 1.0, q.y));
        float a = mix(radial, rect, uShape);
        float d = length(cameraPosition - vWorldPos);
        a *= 1.0 - smoothstep(uFog.x, uFog.y * 1.3, d);
        gl_FragColor = vec4(uColor * a * uIntensity * mix(1.0, 0.35, uTheme) * uSceneFade, 1.0);
      }
    `,
  });
