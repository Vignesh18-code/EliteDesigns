import {
  BackSide,
  Color,
  CylinderGeometry,
  Group,
  LinearMipmapLinearFilter,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector4,
} from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { GLSL_COMMON, PALETTE, POOL_COUNT, SHADOW_COUNT, shared } from './shared';

const floorShader = {
  name: 'GalleryFloor',
  uniforms: {
    color: { value: new Color(0xffffff) },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vReflUv;
    varying vec3 vWorldPos;
    void main() {
      vReflUv = textureMatrix * vec4(position, 1.0);
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec3 uFloorDark, uFloorLight, uFogColor;
    uniform vec2 uFog;
    uniform float uTheme, uReflect, uSceneFade;
    uniform vec4 uPools[${POOL_COUNT}];
    uniform vec3 uPoolColors[${POOL_COUNT}];
    uniform vec4 uShadows[${SHADOW_COUNT}];
    varying vec4 vReflUv;
    varying vec3 vWorldPos;
    ${GLSL_COMMON}

    void main() {
      vec2 p = vWorldPos.xz;
      float n = fbm(p * 0.9);
      float grain = fbm(p * 9.0);
      float streak = fbm(vec2(p.x * 0.35, p.y * 2.6));

      // Polished concrete: the reflection is blurred through the mip chain
      // and pushed around by the surface noise.
      vec4 ruv = vReflUv;
      ruv.xy += (vec2(n, grain) - 0.5) * vec2(0.03, 0.07) * ruv.w;
      vec3 refl = texture2DProj(tDiffuse, ruv, 3.0).rgb * 0.6
                + texture2DProj(tDiffuse, ruv, 5.0).rgb * 0.4;

      vec3 base = mix(uFloorDark, uFloorLight, uTheme);
      base *= 0.85 + 0.25 * n;

      vec3 pools = vec3(0.0);
      for (int i = 0; i < ${POOL_COUNT}; i++) {
        float d = length(p - uPools[i].xz);
        float r = uPools[i].w;
        float a = exp(-(d * d) / (r * r * 0.45));
        pools += uPoolColors[i] * a * (0.8 + 0.4 * streak);
      }

      float shadow = 1.0;
      for (int i = 0; i < ${SHADOW_COUNT}; i++) {
        float d = length(p - uShadows[i].xy);
        float r = uShadows[i].z;
        shadow *= 1.0 - uShadows[i].w * exp(-(d * d) / (r * r));
      }

      vec3 col = base * mix(1.0, 0.75 + 0.25 * shadow, uTheme) * shadow;
      col += pools * shadow * mix(0.4, 0.1, uTheme);

      vec3 V = normalize(cameraPosition - vWorldPos);
      float fres = 0.35 + 0.65 * pow(1.0 - max(V.y, 0.0), 2.0);
      col += refl * uReflect * fres * (0.75 + 0.3 * streak) * mix(1.0, 0.35, uTheme);

      col = applyFog(col, vWorldPos, uFogColor, uFog);
      gl_FragColor = vec4(col * uSceneFade + uFogColor * (1.0 - uSceneFade), 1.0);
    }
  `,
};

export class Room {
  group = new Group();
  floor: Reflector;
  shadows: Vector4[];

  constructor(reflectionScale: number) {
    const size = Math.max(256, Math.round(1024 * reflectionScale));
    this.floor = new Reflector(new PlaneGeometry(70, 70), {
      textureWidth: size * 2,
      textureHeight: size,
      clipBias: 0.003,
      shader: floorShader,
      multisample: 0,
    });
    this.floor.rotation.x = -Math.PI / 2;

    const rt = this.floor.getRenderTarget();
    rt.texture.generateMipmaps = true;
    rt.texture.minFilter = LinearMipmapLinearFilter;

    this.shadows = Array.from({ length: SHADOW_COUNT }, () => new Vector4(0, 0, 0.001, 0));
    const mat = this.floor.material as ShaderMaterial;
    // Reflector clones its uniforms, so re-link the shared ones by reference.
    Object.assign(mat.uniforms, shared, {
      uFloorDark: { value: new Color(PALETTE.dark.floor) },
      uFloorLight: { value: new Color(PALETTE.light.floor) },
      uReflect: { value: 0.5 },
      uShadows: { value: this.shadows },
    });
    this.group.add(this.floor);

    this.group.add(this.createWalls());
  }

  setShadows(list: { x: number; z: number; r: number; s: number }[]) {
    this.shadows.forEach((v, i) => {
      const s = list[i];
      if (s) v.set(s.x, s.z, s.r, s.s);
      else v.set(0, 0, 0.001, 0);
    });
  }

  private createWalls() {
    const geo = new CylinderGeometry(15, 15, 10, 64, 1, true);
    geo.translate(0, 5, 0);
    const mat = new ShaderMaterial({
      side: BackSide,
      uniforms: {
        ...shared,
        uWallDark: { value: new Color(PALETTE.dark.wall) },
        uWallLight: { value: new Color(PALETTE.light.wall) },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uWallDark, uWallLight, uFogColor;
        uniform float uTheme, uSceneFade;
        uniform vec2 uFog;
        uniform vec4 uPools[${POOL_COUNT}];
        uniform vec3 uPoolColors[${POOL_COUNT}];
        varying vec3 vWorldPos;
        varying vec2 vUv;
        ${GLSL_COMMON}
        void main() {
          vec3 base = mix(uWallDark, uWallLight, uTheme);
          float h = vWorldPos.y;
          base *= mix(0.6, 1.0, smoothstep(0.0, 2.5, h)) * mix(1.0, 0.5, smoothstep(3.5, 9.0, h));
          vec3 spill = vec3(0.0);
          for (int i = 0; i < ${POOL_COUNT}; i++) {
            float d = length(vWorldPos.xz - uPools[i].xz);
            spill += uPoolColors[i] * exp(-d * 0.35) * exp(-h * 0.6) * 0.25;
          }
          vec3 col = base + spill * mix(1.0, 0.2, uTheme);
          col = mix(col, uFogColor, 0.75);
          gl_FragColor = vec4(col * uSceneFade + uFogColor * (1.0 - uSceneFade), 1.0);
        }
      `,
    });
    return new Mesh(geo, mat);
  }
}
