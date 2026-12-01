import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { OCCLUDER_LAYER } from './lines';
import { GLSL_COMMON, shared } from './shared';

/**
 * The energy globe from the reference's Creator Tech page:
 * a gold fresnel shell with flowing bands, comet-like streaks orbiting its surface,
 * an inner haze and drifting gold sparks.
 */

const additive = {
  transparent: true,
  depthWrite: false,
  blending: AdditiveBlending,
} as const;

const rand = (() => {
  let s = 20261107;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
})();

export interface GlobeOptions {
  radius: number;
  color: Color;
}

export class EnergyGlobe extends Group {
  private spin = new Group();

  constructor(private opts: GlobeOptions) {
    super();
    this.add(this.spin);
    this.spin.add(this.createShell(), this.createGrid(), this.createStreaks());
    this.add(this.createHaze(), this.createSparks());
  }

  update(delta: number) {
    this.spin.rotation.y += delta * 0.035;
  }

  /** Glass-like bubble: bright at the silhouette, almost clear in the middle. */
  private createShell() {
    const mat = new ShaderMaterial({
      ...additive,
      side: DoubleSide,
      uniforms: {
        uTime: shared.uTime,
        uColor: { value: this.opts.color.clone().multiplyScalar(1.5) },
      },
      vertexShader: /* glsl */ `
        varying vec3 vN;
        varying vec3 vV;
        varying vec3 vP;
        void main() {
          vP = position;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uColor;
        varying vec3 vN;
        varying vec3 vV;
        varying vec3 vP;
        ${GLSL_COMMON}
        void main() {
          float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
          vec3 p = normalize(vP);
          float lon = atan(p.z, p.x);
          float flow = fbm(vec2(lon * 1.6 + uTime * 0.12, p.y * 2.4 - uTime * 0.05));
          float bands = smoothstep(0.42, 0.85, flow);
          // Brighter towards the lower rim, as the platform light catches it.
          float lower = mix(1.35, 0.7, smoothstep(-1.0, 0.8, p.y));
          float a = pow(f, 3.5) * (0.25 + 0.8 * bands) * lower + pow(f, 10.0) * 0.6;
          gl_FragColor = vec4(uColor * a, 1.0);
        }
      `,
    });
    return new Mesh(new SphereGeometry(this.opts.radius, 72, 48), mat);
  }

  /** World-globe grid: thin, light latitude and longitude lines, fainter on the far side. */
  private createGrid() {
    const mat = new ShaderMaterial({
      ...additive,
      side: DoubleSide,
      uniforms: {
        uColor: { value: this.opts.color.clone().multiplyScalar(0.6) },
        uMeridians: { value: 18 },
        uParallels: { value: 10 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vP;
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          vP = position;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uMeridians, uParallels;
        varying vec3 vP;
        varying vec3 vN;
        varying vec3 vV;

        // Anti-aliased line at every whole step of x; w is x's screen-space rate of change.
        float gridLine(float x, float w) {
          float d = abs(fract(x - 0.5) - 0.5);
          return 1.0 - smoothstep(w * 0.3, w * 1.1, d);
        }

        void main() {
          vec3 p = normalize(vP);
          float lon = atan(p.z, p.x) / 6.2831853 + 0.5;
          float lat = asin(clamp(p.y, -1.0, 1.0)) / 3.1415927 + 0.5;
          // Measure longitude's rate across the atan seam too, so the seam doesn't smear.
          float wLon = min(fwidth(lon), fwidth(fract(lon + 0.5))) * uMeridians;
          float wLat = fwidth(lat) * uParallels;
          float meridian = gridLine(lon * uMeridians, wLon);
          // Meridians crowd at the poles; let them fade out there.
          meridian *= 1.0 - smoothstep(0.82, 0.98, abs(p.y));
          float parallel = gridLine(lat * uParallels, wLat) * (1.0 - smoothstep(0.9, 0.99, abs(p.y)));
          float line = max(meridian, parallel);
          float edge = 1.0 - abs(dot(normalize(vN), normalize(vV)));
          float side = gl_FrontFacing ? 1.0 : 0.4;
          gl_FragColor = vec4(uColor * line * side * (0.45 + 0.55 * edge), 1.0);
        }
      `,
    });
    return new Mesh(new SphereGeometry(this.opts.radius * 1.002, 96, 64), mat);
  }

  /** Thin camera-facing ribbons on circles around the sphere, each carrying a moving comet. */
  private createStreaks() {
    const R = this.opts.radius;
    const ARCS = 10;
    const SEG = 160;
    const pos: number[] = [];
    const tan: number[] = [];
    const side: number[] = [];
    const along: number[] = [];
    const params: number[] = [];
    const index: number[] = [];

    for (let a = 0; a < ARCS; a++) {
      // Evenly spread orbit planes, so a handful of lines still wrap the whole globe.
      const ay = 1 - (a + 0.5) / ARCS;
      const ar = Math.sqrt(1 - ay * ay);
      const at = a * Math.PI * (3 - Math.sqrt(5));
      const axis = new Vector3(Math.cos(at) * ar, ay, Math.sin(at) * ar);
      // Bias towards tilted orbits that sweep across the front, like the reference.
      axis.y *= 0.7;
      axis.normalize();
      const u = new Vector3().crossVectors(axis, Math.abs(axis.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0)).normalize();
      const v = new Vector3().crossVectors(axis, u);
      const r = R * (0.96 + rand() * 0.07);
      const h = (rand() - 0.5) * 0.4 * R;
      const rc = Math.sqrt(Math.max(r * r - h * h, 0.01));
      const speed = (0.025 + rand() * 0.08) * (rand() < 0.5 ? -1 : 1);
      const offset = rand();
      const tail = 2.5 + rand() * 1.5;
      const bright = 0.8 + rand() * 0.35;
      const comets = 1;
      const base = pos.length / 3;

      for (let i = 0; i <= SEG; i++) {
        const t = i / SEG;
        const ang = t * Math.PI * 2;
        const c = Math.cos(ang);
        const s = Math.sin(ang);
        const p = axis.clone().multiplyScalar(h).addScaledVector(u, c * rc).addScaledVector(v, s * rc);
        const d = u.clone().multiplyScalar(-s).addScaledVector(v, c);
        for (const sd of [-1, 1]) {
          pos.push(p.x, p.y, p.z);
          tan.push(d.x, d.y, d.z);
          side.push(sd);
          along.push(t * comets);
          params.push(speed, offset, tail, bright);
        }
        if (i < SEG) {
          const k = base + i * 2;
          index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        }
      }
    }

    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    geo.setAttribute('aTangent', new BufferAttribute(new Float32Array(tan), 3));
    geo.setAttribute('aSide', new BufferAttribute(new Float32Array(side), 1));
    geo.setAttribute('aT', new BufferAttribute(new Float32Array(along), 1));
    geo.setAttribute('aParams', new BufferAttribute(new Float32Array(params), 4));
    geo.setIndex(index);

    const mat = new ShaderMaterial({
      ...additive,
      side: DoubleSide,
      uniforms: {
        uTime: shared.uTime,
        uWidth: { value: R * 0.003 },
        uColor: { value: this.opts.color.clone().multiplyScalar(2.0) },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aTangent;
        attribute float aSide;
        attribute float aT;
        attribute vec4 aParams;
        uniform float uTime, uWidth;
        varying float vI;
        varying float vSide;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vec3 tv = normalize(mat3(modelViewMatrix) * aTangent);
          vec3 across = normalize(cross(tv, normalize(-mv.xyz)));
          mv.xyz += across * aSide * uWidth;
          gl_Position = projectionMatrix * mv;
          float ph = fract(aT - uTime * aParams.x + aParams.y);
          vI = (0.022 + pow(ph, aParams.z)) * aParams.w;
          vSide = aSide;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        varying float vI;
        varying float vSide;
        void main() {
          float a = vI * (1.0 - abs(vSide) * 0.6);
          gl_FragColor = vec4(uColor * a, 1.0);
        }
      `,
    });
    return new Mesh(geo, mat);
  }

  /** Warm haze inside the bubble, always facing the camera. */
  private createHaze() {
    const size = this.opts.radius * 2.5;
    return new Mesh(
      new PlaneGeometry(size, size),
      new ShaderMaterial({
        ...additive,
        uniforms: { uColor: { value: this.opts.color.clone().multiplyScalar(0.1) } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
            mv.xy += position.xy;
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          varying vec2 vUv;
          void main() {
            float d = length(vUv - 0.5) * 2.0;
            float a = pow(max(1.0 - d, 0.0), 2.2);
            gl_FragColor = vec4(uColor * a, 1.0);
          }
        `,
      }),
    );
  }

  /** Gold sparks orbiting and rising around the globe, denser near the shell. */
  private createSparks() {
    const R = this.opts.radius;
    const N = 900;
    const orbit = new Float32Array(N * 3);
    const motion = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const near = rand() < 0.7;
      const r = near ? R * (0.75 + rand() * 0.85) : R * (1.6 + Math.pow(rand(), 0.8) * 2.4);
      orbit[i * 3] = r;
      orbit[i * 3 + 1] = -R * 1.1 + rand() * R * 3.2;
      orbit[i * 3 + 2] = rand() * Math.PI * 2;
      motion[i * 3] = (0.03 + rand() * 0.12) * (rand() < 0.5 ? -1 : 1);
      motion[i * 3 + 1] = 0.02 + rand() * 0.08;
      motion[i * 3 + 2] = rand();
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(N * 3), 3));
    geo.setAttribute('aOrbit', new BufferAttribute(orbit, 3));
    geo.setAttribute('aMotion', new BufferAttribute(motion, 3));
    const points = new Points(
      geo,
      new ShaderMaterial({
        ...additive,
        uniforms: {
          uTime: shared.uTime,
          uResolution: shared.uResolution,
          uSpan: { value: R * 3.2 },
          uFloor: { value: -R * 1.1 },
          uColor: { value: this.opts.color.clone().multiplyScalar(2.4) },
        },
        vertexShader: /* glsl */ `
          attribute vec3 aOrbit;
          attribute vec3 aMotion;
          uniform float uTime, uSpan, uFloor;
          uniform vec2 uResolution;
          varying float vA;
          void main() {
            float ang = aOrbit.z + uTime * aMotion.x;
            float y = uFloor + mod(aOrbit.y - uFloor + uTime * aMotion.y, uSpan);
            vec3 p = vec3(cos(ang) * aOrbit.x, y, sin(ang) * aOrbit.x);
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            float twinkle = 0.45 + 0.55 * sin(uTime * (1.5 + aMotion.z * 3.0) + aMotion.z * 40.0);
            // Fade in at the bottom and out at the top of the column.
            float life = (y - uFloor) / uSpan;
            vA = twinkle * smoothstep(0.0, 0.12, life) * smoothstep(1.0, 0.75, life);
            float size = mix(1.4, 4.2, fract(aMotion.z * 13.7));
            gl_PointSize = size * (uResolution.y / 1000.0) * (8.0 / -mv.z);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          varying float vA;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float a = pow(smoothstep(0.5, 0.0, d), 1.6) * vA;
            gl_FragColor = vec4(uColor * a, 1.0);
          }
        `,
      }),
    );
    // Positions are computed in the shader; keep it from being culled by an empty bounding sphere.
    points.frustumCulled = false;
    return points;
  }
}

/**
 * The dark platform under the globe: a near-black disc with a bright rim,
 * and gold light escaping from underneath it across the floor.
 */
export const createGlowPlatform = (radius: number, color: Color) => {
  const group = new Group();

  const disc = new Mesh(
    new CylinderGeometry(radius, radius * 1.015, 0.1, 128),
    new ShaderMaterial({
      uniforms: { uGlow: { value: color.clone() }, uR: { value: radius } },
      vertexShader: /* glsl */ `
        varying vec3 vP;
        varying vec3 vN;
        void main() {
          vP = position;
          vN = normal;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uGlow;
        uniform float uR;
        varying vec3 vP;
        varying vec3 vN;
        void main() {
          float r = length(vP.xz) / uR;
          vec3 col = vec3(0.012);
          if (vN.y > 0.5) {
            col += uGlow * 0.05 * (1.0 - smoothstep(0.0, 1.0, r));
            col += uGlow * 0.6 * smoothstep(0.95, 1.0, r);
          } else {
            // The side catches the light coming from beneath.
            col += uGlow * 0.35 * smoothstep(0.05, -0.05, vP.y);
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  );
  disc.position.y = 0.05;
  disc.layers.enable(OCCLUDER_LAYER);

  const ringMat = new ShaderMaterial({
    ...additive,
    uniforms: { uColor: { value: color.clone().multiplyScalar(3.2) } },
    vertexShader: /* glsl */ `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `uniform vec3 uColor; void main() { gl_FragColor = vec4(uColor, 1.0); }`,
  });
  const rim = new Mesh(new TorusGeometry(radius * 1.004, 0.009, 8, 256), ringMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.1;

  const size = radius * 7;
  const spill = new Mesh(
    new PlaneGeometry(size, size),
    new ShaderMaterial({
      ...additive,
      uniforms: { uColor: { value: color.clone().multiplyScalar(1.6) }, uR: { value: radius }, uSize: { value: size } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uR, uSize;
        varying vec2 vUv;
        void main() {
          float d = length(vUv - 0.5) * uSize;
          float out_ = max(d - uR, 0.0);
          float ring = exp(-pow(out_ / (uR * 0.28), 1.3)) * smoothstep(uR * 0.97, uR * 1.01, d);
          float wide = exp(-(d * d) / (uR * uR * 5.0));
          float a = ring * 1.0 + wide * 0.3;
          gl_FragColor = vec4(uColor * a, 1.0);
        }
      `,
    }),
  );
  spill.rotation.x = -Math.PI / 2;
  spill.position.y = 0.012;

  group.add(disc, rim, spill);
  return group;
};
