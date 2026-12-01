import {
  Camera,
  Color,
  DoubleSide,
  HalfFloatType,
  NearestFilter,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  Texture,
  Uniform,
  Vector2,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { Effect, Pass } from 'postprocessing';

/** Meshes drawn with pen lines (figures, props). */
export const SKETCH_LAYER = 1;
/** Meshes that hide pen lines behind them but get none themselves (screens). */
export const OCCLUDER_LAYER = 2;

const vertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying float vDepth;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDepth = -mv.z;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mv;
  }
`;

/**
 * Renders view-space normals + linear depth of the sketch meshes into a buffer,
 * with screens written as depth-only occluders. The edge effect reads it to draw contours.
 */
export class SketchLinePass extends Pass {
  target: WebGLRenderTarget;
  private normalMaterial = new ShaderMaterial({
    side: DoubleSide,
    vertexShader,
    fragmentShader: /* glsl */ `
      varying vec3 vNormal;
      varying float vDepth;
      void main() {
        vec3 n = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
        gl_FragColor = vec4(n, vDepth);
      }
    `,
  });
  private occluderMaterial = new ShaderMaterial({
    side: DoubleSide,
    vertexShader,
    fragmentShader: /* glsl */ `
      varying vec3 vNormal;
      varying float vDepth;
      void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, vDepth); }
    `,
  });
  private clearColor = new Color();

  constructor(scene: Scene, camera: Camera) {
    super('SketchLinePass', scene, camera);
    this.needsSwap = false;
    this.target = new WebGLRenderTarget(1, 1, {
      type: HalfFloatType,
      format: RGBAFormat,
      minFilter: NearestFilter,
      magFilter: NearestFilter,
      depthBuffer: true,
    });
  }

  get texture(): Texture {
    return this.target.texture;
  }

  render(renderer: WebGLRenderer) {
    const scene = this.scene;
    const camera = this.camera;
    const background = scene.background;
    const layers = camera.layers.mask;
    const autoClear = renderer.autoClear;
    const clearAlpha = renderer.getClearAlpha();
    renderer.getClearColor(this.clearColor);

    scene.background = null;
    renderer.autoClear = false;
    renderer.setRenderTarget(this.target);
    renderer.setClearColor(0x000000, 0);
    renderer.clear(true, true, false);

    scene.overrideMaterial = this.occluderMaterial;
    camera.layers.set(OCCLUDER_LAYER);
    renderer.render(scene, camera);

    scene.overrideMaterial = this.normalMaterial;
    camera.layers.set(SKETCH_LAYER);
    renderer.render(scene, camera);

    scene.overrideMaterial = null;
    camera.layers.mask = layers;
    scene.background = background;
    renderer.autoClear = autoClear;
    renderer.setClearColor(this.clearColor, clearAlpha);
  }

  setSize(width: number, height: number) {
    this.target.setSize(width, height);
  }

  dispose() {
    this.target.dispose();
    this.normalMaterial.dispose();
    this.occluderMaterial.dispose();
    super.dispose();
  }
}

/**
 * Hand-drawn contour lines: silhouettes, overlaps and creases, with a slow wobble
 * and the occasional doubled stroke, like a pen going over a line twice.
 */
export class SketchEdgeEffect extends Effect {
  constructor(lines: Texture) {
    super(
      'SketchEdgeEffect',
      /* glsl */ `
        uniform sampler2D tLines;
        uniform float uWidth;
        uniform float uStrength;
        uniform vec3 uInk;
        uniform vec2 uFade;

        float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vnoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), u.x), u.y);
        }

        float edgeAt(vec2 uv, float w) {
          vec4 c = texture2D(tLines, uv);
          if (dot(c.xyz, c.xyz) < 0.25) return 0.0;
          float e = 0.0;
          for (int i = 0; i < 8; i++) {
            float a = float(i) * 0.7853982;
            vec4 n = texture2D(tLines, uv + vec2(cos(a), sin(a)) * w * texelSize);
            bool sketch = dot(n.xyz, n.xyz) > 0.25;
            float rel = (n.w - c.w) / max(c.w, 1e-3);
            // A neighbour that is empty or clearly farther away: this pixel is on a front contour.
            float depthEdge = n.w <= 0.0 ? 1.0 : smoothstep(0.02, 0.05, rel);
            // Same surface, sharply turning (box corners, folds): a crease.
            float crease = sketch ? smoothstep(0.55, 0.8, 1.0 - dot(c.xyz, n.xyz)) : 0.0;
            e = max(e, max(depthEdge, crease));
          }
          return e * (1.0 - smoothstep(uFade.x, uFade.y, c.w));
        }

        void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
          vec2 px = uv * resolution;
          vec2 wob = (vec2(vnoise(px / 42.0), vnoise(px / 42.0 + 17.3)) - 0.5) * 2.4 * uWidth * texelSize;
          float line = edgeAt(uv + wob, uWidth);
          // Now and then a second, looser pass over the same contour.
          float patchy = smoothstep(0.58, 0.82, vnoise(px / 150.0 + 3.7));
          vec2 wob2 = (vec2(vnoise(px / 26.0 + 5.1), vnoise(px / 26.0 + 41.7)) - 0.5) * 5.0 * uWidth * texelSize;
          line = max(line, edgeAt(uv + wob2, uWidth * 1.25) * patchy * 0.45);
          outputColor = vec4(mix(inputColor.rgb, uInk, clamp(line, 0.0, 1.0) * uStrength), inputColor.a);
        }
      `,
      {
        uniforms: new Map<string, Uniform>([
          ['tLines', new Uniform(lines)],
          ['uWidth', new Uniform(1.4)],
          ['uStrength', new Uniform(1)],
          ['uInk', new Uniform(new Color('#e4e4e1'))],
          ['uFade', new Uniform(new Vector2(12, 24))],
        ]),
      },
    );
  }

  set width(px: number) {
    this.uniforms.get('uWidth')!.value = px;
  }

  get ink() {
    return this.uniforms.get('uInk')!.value as Color;
  }

}
