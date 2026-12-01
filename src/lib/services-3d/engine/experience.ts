import gsap from 'gsap';
import {
  Color,
  Mesh,
  NoToneMapping,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Texture,
  Timer,
  WebGLRenderer,
} from 'three';
import { getConcept, CONCEPTS, type ConceptId } from '../config';
import { Assets, SCENE_ASSETS } from './assets';
import { CameraRig } from './camera-rig';
import { createHatchTexture } from './hatch';
import { Kit } from './kit';
import { Post } from './post';
import { Room } from './room';
import { ConceptScene } from './scenes/concept-scene';
import { ShootScene } from './scenes/shoot-scene';
import { StudioScene } from './scenes/studio-scene';
import { TechScene } from './scenes/tech-scene';
import { PALETTE, POOL_COUNT, shared } from './shared';

export interface ExperienceOptions {
  mobile: boolean;
  reduced: boolean;
}

const darkBg = new Color(PALETTE.dark.bg);
const lightBg = new Color(PALETTE.light.bg);

const BUILDERS: Record<ConceptId, typeof ShootScene | typeof StudioScene | typeof TechScene> = {
  shoot: ShootScene,
  studio: StudioScene,
  tech: TechScene,
};

export class Experience {
  renderer: WebGLRenderer;
  scene = new Scene();
  camera = new PerspectiveCamera(30, 1, 0.1, 80);
  rig: CameraRig;
  post: Post;
  room: Room;
  scenes = new Map<ConceptId, ConceptScene>();
  active: ConceptScene | null = null;

  private timer = new Timer();
  private running = false;
  private dpr: number;
  private maxDpr: number;
  private frameTimes: number[] = [];
  private switching: gsap.core.Timeline | null = null;
  private bokehBoost = { v: 0 };
  private disposed = false;
  private light = false;
  private kit: Kit | null = null;
  private assets: Assets | null = null;
  private setup: Promise<void> | null = null;
  private builds = new Map<ConceptId, Promise<ConceptScene>>();

  constructor(private canvas: HTMLCanvasElement, private opts: ExperienceOptions) {
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: 'high-performance',
      stencil: false,
      depth: true,
    });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NoToneMapping;
    this.maxDpr = Math.min(window.devicePixelRatio || 1, opts.mobile ? 1.5 : 1.75);
    this.dpr = this.maxDpr;
    this.renderer.setPixelRatio(this.dpr);

    this.scene.background = darkBg.clone();
    this.rig = new CameraRig(this.camera, opts.reduced);
    this.post = new Post(this.renderer, this.scene, this.camera, opts.mobile);
    this.post.fade.fade = 1;
    this.rig.intro.t = 0;

    this.room = new Room(opts.mobile ? 0.35 : 0.5);
    this.scene.add(this.room.group);

    this.onResize();
    window.addEventListener('resize', this.onResize);
    window.addEventListener('pointermove', this.onPointer, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  /** Shared by every scene: the pen texture, the loaders and the fonts the screen UIs are drawn with. */
  private init() {
    this.setup ??= (async () => {
      const aniso = Math.min(this.renderer.capabilities.getMaxAnisotropy(), 8);
      this.assets = new Assets(aniso);
      await Promise.all([
        document.fonts.load('600 32px "Host Grotesk"'),
        document.fonts.load('400 32px "Host Grotesk"'),
        document.fonts.load('400 64px Anton'),
      ]);
      this.kit = new Kit(this.assets, createHatchTexture(aniso));
    })();
    return this.setup;
  }

  /** Downloads and builds one service's scene the first time it is needed. */
  ensureScene(id: ConceptId) {
    let build = this.builds.get(id);
    if (!build) {
      build = (async () => {
        await this.init();
        await this.assets!.load(SCENE_ASSETS[id]);
        if (this.disposed) throw new Error('Experience disposed');
        const s = new BUILDERS[id](this.kit!, getConcept(id));
        s.build();
        s.setTheme(this.light);
        this.scene.add(s.group);
        this.scenes.set(id, s);
        // Compile its shaders without blocking, so the first frame of a switch doesn't stall.
        s.group.visible = true;
        const compiled = this.renderer.compileAsync(s.group, this.camera, this.scene);
        s.group.visible = this.active === s;
        await compiled;
        return s;
      })();
      this.builds.set(id, build);
    }
    return build;
  }

  /** Builds the other services in the background, one at a time, once the first is on screen. */
  async preloadOthers() {
    for (const c of CONCEPTS) {
      if (this.disposed) return;
      await this.ensureScene(c.id).catch(() => undefined);
    }
  }

  /** Swap the visible concept. With `animate`, dips to black and dollies in. */
  async setConcept(id: ConceptId, animate: boolean) {
    const next = await this.ensureScene(id);
    if (this.disposed || next === this.active) return;
    if (!animate || !this.active) {
      this.apply(next);
      return;
    }
    this.switching?.kill();
    return new Promise<void>((resolve) => {
      const fade = this.post.fade;
      const tl = gsap.timeline({ onComplete: resolve });
      tl.to(fade, { fade: 1, duration: 0.65, ease: 'power2.in' }, 0)
        .to(this.rig.intro, { t: 0.82, duration: 0.65, ease: 'power2.in' }, 0)
        .to(this.bokehBoost, { v: 6, duration: 0.65, ease: 'power2.in' }, 0)
        .add(() => this.apply(next))
        .to(fade, { fade: 0, duration: 1.1, ease: 'power2.out' })
        .to(this.rig.intro, { t: 1, duration: 2.2, ease: 'expo.out' }, '<')
        .to(this.bokehBoost, { v: 0, duration: 1.8, ease: 'power2.out' }, '<');
      this.switching = tl;
    });
  }

  private apply(next: ConceptScene) {
    if (this.active) this.active.group.visible = false;
    next.group.visible = true;
    this.active = next;
    for (let i = 0; i < POOL_COUNT; i++) {
      const p = next.pools[i];
      if (p) {
        shared.uPools.value[i].set(p.x, p.y, p.z, p.radius);
        shared.uPoolColors.value[i].set(p.color).multiplyScalar(p.intensity);
      } else {
        shared.uPools.value[i].set(0, -50, 0, 0.001);
        shared.uPoolColors.value[i].setRGB(0, 0, 0);
      }
    }
    this.room.setShadows(next.shadows);
    this.rig.setView(next.view);
    this.post.setBloom(next.view.bloom);
  }

  intro() {
    const tl = gsap.timeline();
    tl.to(this.post.fade, { fade: 0, duration: 1.8, ease: 'power2.out' }, 0)
      .fromTo(this.rig.intro, { t: 0 }, { t: 1, duration: this.opts.reduced ? 1.2 : 3.6, ease: 'expo.out' }, 0)
      .fromTo(this.bokehBoost, { v: 8 }, { v: 0, duration: 3.2, ease: 'power3.out' }, 0);
    return tl;
  }

  setTheme(light: boolean, animate = true) {
    this.light = light;
    const target = light ? 1 : 0;
    const onUpdate = () => {
      const t = shared.uTheme.value;
      const bg = darkBg.clone().lerp(lightBg, t);
      (this.scene.background as Color).copy(bg);
      shared.uFogColor.value.copy(bg);
      this.post.fade.color.copy(bg);
    };
    gsap.to(shared.uTheme, { value: target, duration: animate ? 0.9 : 0, ease: 'power2.inOut', onUpdate });
    if (!animate) {
      shared.uTheme.value = target;
      onUpdate();
    }
    this.post.setTheme(light);
    for (const s of this.scenes.values()) s.setTheme(light);
  }

  /** 0 at the top of the page, 1 once the hero has scrolled away. */
  setScroll(p: number) {
    this.rig.scroll = p;
    if (p >= 1) this.stop();
    else this.start();
  }

  start() {
    if (this.running || this.disposed || document.hidden) return;
    this.running = true;
    this.timer.update();
    this.renderer.setAnimationLoop(this.tick);
  }

  stop() {
    if (!this.running) return;
    this.running = false;
    this.renderer.setAnimationLoop(null);
  }

  private tick = (timestamp: number) => {
    this.timer.update(timestamp);
    const delta = Math.min(this.timer.getDelta(), 1 / 20);
    const time = this.timer.getElapsed();
    shared.uTime.value = time;

    this.rig.update(time, delta);
    this.active?.update(time, delta);

    const view = this.active?.view;
    if (view) {
      const focus = this.camera.position.distanceTo(view.focusPoint);
      shared.uFocus.value.set(focus, view.range);
      this.post.setFocus(focus, view.range, view.bokeh + this.bokehBoost.v);
    }
    this.post.render(delta);
    this.adaptQuality(delta);
  };

  /** Drops resolution on slow GPUs, one notch at a time. */
  private adaptQuality(delta: number) {
    this.frameTimes.push(delta);
    if (this.frameTimes.length < 90) return;
    const avg = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
    this.frameTimes.length = 0;
    if (avg > 1 / 42 && this.dpr > 1) {
      this.dpr = Math.max(1, this.dpr - 0.25);
      this.renderer.setPixelRatio(this.dpr);
      this.onResize();
    }
  }

  private onResize = () => {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.post.setSize(w, h);
    this.rig.resize(w / h);
    shared.uResolution.value.set(w * this.dpr, h * this.dpr);
    this.post.setLineWidth(this.dpr);
  };

  private onVisibility = () => (document.hidden ? this.stop() : this.start());

  /** Frees the GPU and every listener, for when the page unmounts. */
  dispose() {
    this.stop();
    this.disposed = true;
    this.switching?.kill();
    gsap.killTweensOf([this.post.fade, this.rig.intro, this.bokehBoost, shared.uTheme]);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onPointer);
    document.removeEventListener('visibilitychange', this.onVisibility);

    const textures = new Set<Texture>();
    this.scene.traverse((o) => {
      const mesh = o as Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
      for (const mat of mats) {
        for (const u of Object.values((mat as ShaderMaterial).uniforms ?? {})) {
          if ((u?.value as Texture | undefined)?.isTexture) textures.add(u.value as Texture);
        }
        mat.dispose();
      }
    });
    textures.forEach((t) => t.dispose());
    this.room.floor.dispose();
    this.post.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  private onPointer = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    this.rig.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
  };
}
