import { Color, HalfFloatType, PerspectiveCamera, Scene, Uniform, Vector2, WebGLRenderer } from 'three';
import {
  BlendFunction,
  BloomEffect,
  ChromaticAberrationEffect,
  DepthOfFieldEffect,
  Effect,
  EffectComposer,
  EffectPass,
  NoiseEffect,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from 'postprocessing';
import { SketchEdgeEffect, SketchLinePass } from './lines';

/** Full-screen fade to a colour, used between scenes. */
class FadeEffect extends Effect {
  constructor() {
    super(
      'FadeEffect',
      /* glsl */ `
        uniform vec3 uColor;
        uniform float uFade;
        void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
          outputColor = vec4(mix(inputColor.rgb, uColor, uFade), inputColor.a);
        }
      `,
      {
        uniforms: new Map<string, Uniform>([
          ['uColor', new Uniform(new Color('#0a0a0a'))],
          ['uFade', new Uniform(0)],
        ]),
      },
    );
  }
  get fade() {
    return this.uniforms.get('uFade')!.value as number;
  }
  set fade(v: number) {
    this.uniforms.get('uFade')!.value = v;
  }
  get color() {
    return this.uniforms.get('uColor')!.value as Color;
  }
}

export class Post {
  composer: EffectComposer;
  dof: DepthOfFieldEffect;
  bloom: BloomEffect;
  ca: ChromaticAberrationEffect;
  vignette: VignetteEffect;
  noise: NoiseEffect;
  fade: FadeEffect;
  edges: SketchEdgeEffect;

  constructor(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, mobile: boolean) {
    this.composer = new EffectComposer(renderer, {
      frameBufferType: HalfFloatType,
      multisampling: mobile ? 0 : 4,
    });
    this.composer.addPass(new RenderPass(scene, camera));

    // Pen contours go on before depth of field, so blurred figures get a soft blurred rim.
    const linePass = new SketchLinePass(scene, camera);
    this.composer.addPass(linePass);
    this.edges = new SketchEdgeEffect(linePass.texture);

    this.dof = new DepthOfFieldEffect(camera, {
      focusDistance: 10,
      focusRange: 3.2,
      bokehScale: 3.4,
      resolutionScale: mobile ? 0.35 : 0.5,
    });
    this.bloom = new BloomEffect({
      mipmapBlur: true,
      luminanceThreshold: 1.0,
      luminanceSmoothing: 0.12,
      intensity: 1.05,
      radius: 0.78,
    });
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
    this.ca = new ChromaticAberrationEffect({
      offset: new Vector2(0.0022, 0.0012),
      radialModulation: true,
      modulationOffset: 0.32,
    });
    this.vignette = new VignetteEffect({ offset: 0.22, darkness: 0.68 });
    this.noise = new NoiseEffect({ premultiply: false, blendFunction: BlendFunction.OVERLAY });
    this.noise.blendMode.opacity.value = 0.11;
    this.fade = new FadeEffect();

    this.composer.addPass(new EffectPass(camera, this.edges));
    this.composer.addPass(new EffectPass(camera, this.dof));
    this.composer.addPass(new EffectPass(camera, this.bloom, tone));
    this.composer.addPass(new EffectPass(camera, this.ca));
    this.composer.addPass(new EffectPass(camera, this.vignette, this.noise, this.fade));
  }

  setFocus(distance: number, range: number, bokeh: number) {
    this.dof.cocMaterial.focusDistance = distance;
    this.dof.cocMaterial.focusRange = range;
    this.dof.bokehScale = bokeh;
  }

  setBloom(intensity: number) {
    this.bloom.intensity = intensity;
  }

  setTheme(light: boolean) {
    this.vignette.darkness = light ? 0.28 : 0.68;
    this.bloom.intensity = light ? 0.35 : 1.05;
    this.noise.blendMode.opacity.value = light ? 0.07 : 0.11;
    this.edges.ink.set(light ? '#1e1e1e' : '#e4e4e1');
  }

  /** Contour width in device pixels; roughly one CSS pixel at any pixel ratio. */
  setLineWidth(dpr: number) {
    this.edges.width = Math.max(1, dpr * 0.62);
  }

  setSize(w: number, h: number) {
    this.composer.setSize(w, h, false);
  }

  render(delta: number) {
    this.composer.render(delta);
  }

  dispose() {
    this.composer.dispose();
  }
}
