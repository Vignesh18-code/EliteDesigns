import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { CONCEPTS, getConcept, type Concept, type ConceptId } from './config';
import type { Experience } from './engine/experience';
import { Hero } from './ui/hero';
import { Sections } from './ui/sections';

gsap.registerPlugin(ScrollTrigger);

export interface MountOptions {
  initial: ConceptId;
  /** Ask the host to change the route. The host answers by calling `select`. */
  navigate(id: ConceptId): void;
}

export interface ServicesApp {
  /** Move to another service in place, with the scene transition. */
  select(id: ConceptId): void;
  destroy(): void;
}

/**
 * Mounts the 3D services hero inside `root` (the markup rendered by the React wrapper).
 * Everything it creates — WebGL, Lenis, ScrollTriggers, listeners, audio — is undone by `destroy`.
 */
export const mountServices = (root: HTMLElement, opts: MountOptions): ServicesApp => {
  const mobile = matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cleanups: (() => void)[] = [];
  const listen = <T extends EventTarget>(target: T, type: string, fn: EventListener, options?: AddEventListenerOptions) => {
    target.addEventListener(type, fn, options);
    cleanups.push(() => target.removeEventListener(type, fn, options));
  };

  let current: Concept = getConcept(opts.initial);
  let experience: Experience | null = null;
  let ready = false;
  let busy = false;
  let pending: ConceptId | null = null;
  let destroyed = false;

  const setAccent = (c: Concept) => root.style.setProperty('--accent', c.accent);
  const nextOf = (c: Concept) => CONCEPTS[(CONCEPTS.indexOf(c) + 1) % CONCEPTS.length];

  setAccent(current);
  document.documentElement.classList.add('ed3d-active');
  cleanups.push(() => document.documentElement.classList.remove('ed3d-active'));
  window.scrollTo(0, 0);

  /* ---------- Smooth scroll ---------- */

  const lenis = new Lenis({ lerp: reduced ? 1 : 0.09, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  const raf = (t: number) => lenis.raf(t * 1000);
  gsap.ticker.add(raf);
  cleanups.push(() => {
    gsap.ticker.remove(raf);
    lenis.destroy();
  });

  /* ---------- UI ---------- */

  // A fresh canvas per mount: a canvas whose context was released can't host a new renderer.
  const canvas = document.createElement('canvas');
  canvas.className = 'webgl';
  canvas.setAttribute('aria-hidden', 'true');
  const shade = root.querySelector<HTMLElement>('[data-shade]')!;
  shade.before(canvas);
  cleanups.push(() => canvas.remove());

  const hero = new Hero(root, (id) => opts.navigate(id));
  cleanups.push(() => hero.destroy());
  const sections = new Sections(root, () => opts.navigate(nextOf(current).id));
  cleanups.push(() => sections.destroy());

  const select = async (id: ConceptId) => {
    const next = getConcept(id);
    if (destroyed || next === current) return;
    if (!ready) {
      // The first scene is still loading: switch the copy now; boot shows the right scene.
      current = next;
      setAccent(next);
      hero.render(next, 'switch');
      sections.render(next, nextOf(next));
      return;
    }
    if (busy) {
      pending = id;
      return;
    }
    busy = true;
    if (lenis.scroll > 10) {
      await new Promise<void>((resolve) => lenis.scrollTo(0, { duration: reduced ? 0 : 1.3, onComplete: () => resolve() }));
    }
    if (destroyed) return;
    current = next;
    setAccent(next);
    hero.render(next, 'switch');
    sections.render(next, nextOf(next));
    await (experience?.setConcept(next.id, !reduced) ?? Promise.resolve());
    busy = false;
    if (pending && pending !== current.id) {
      const queued = pending;
      pending = null;
      select(queued);
    }
    pending = null;
  };

  /* ---------- Scroll ---------- */

  listen(root.querySelector('[data-scroll-down]')!, 'click', () => {
    lenis.scrollTo(root.querySelector<HTMLElement>('[data-statement-section]')!, { duration: reduced ? 0 : 1.4 });
  });

  const heroTrigger = ScrollTrigger.create({
    trigger: root.querySelector('[data-hero]'),
    start: 'top top',
    end: 'bottom top',
    scrub: true,
    onUpdate: (self) => {
      const p = self.progress;
      canvas.style.transform = `translate3d(0, ${-p * 32}vh, 0)`;
      shade.style.opacity = String(Math.min(1, p * 1.15));
      experience?.setScroll(p);
    },
  });
  cleanups.push(() => heroTrigger.kill());

  listen(window, 'keydown', (e) => {
    const ev = e as KeyboardEvent;
    if (lenis.scroll > 10 || ev.target instanceof HTMLInputElement || ev.target instanceof HTMLTextAreaElement) return;
    const i = CONCEPTS.indexOf(current);
    if (ev.key === 'ArrowRight') opts.navigate(CONCEPTS[(i + 1) % CONCEPTS.length].id);
    if (ev.key === 'ArrowLeft') opts.navigate(CONCEPTS[(i + CONCEPTS.length - 1) % CONCEPTS.length].id);
  });

  /* ---------- Boot ---------- */

  /* No loading screen: the copy is on screen at once and the 3D fades in when its scene is built. */
  const boot = async () => {
    hero.render(current, 'intro');
    sections.render(current, nextOf(current));
    ScrollTrigger.refresh();

    try {
      const { Experience } = await import('./engine/experience');
      if (destroyed) return;
      const exp = new Experience(canvas, { mobile, reduced });
      experience = exp;
      exp.setTheme(false, false);
      // Only the visible service is downloaded first; re-check in case the route changed meanwhile.
      let shown: ConceptId;
      do {
        shown = current.id;
        await exp.setConcept(shown, false);
        if (destroyed) return;
      } while (shown !== current.id);
      exp.start();
      exp.intro();
      ready = true;
      exp.preloadOthers();
    } catch (err) {
      if (destroyed) return;
      // No WebGL (or a load failure): the page still works as a static layout.
      console.warn('3D scene unavailable, showing the static layout.', err);
      experience?.dispose();
      experience = null;
      canvas.remove();
      ready = true;
    }
  };

  boot();

  return {
    select: (id) => void select(id),
    destroy() {
      destroyed = true;
      for (const fn of cleanups.reverse()) fn();
      experience?.dispose();
      experience = null;
    },
  };
};
