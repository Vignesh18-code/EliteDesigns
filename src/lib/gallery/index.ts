import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { withBasePath } from '@/lib/base-path';
import {
  LINK_BASE,
  REMOTE_UPLOADS,
  athletes,
  faq,
  projects,
  selection,
  services,
  team,
  trail,
  type Athlete,
} from './data';

gsap.registerPlugin(ScrollTrigger);

export interface GalleryOptions {
  /**
   * Create a Lenis smooth scroll for the page. Leave off when the host page already
   * runs one (the 3D service pages do): the scroll animations follow whichever is active.
   */
  smooth: boolean;
}

export interface GalleryApp {
  destroy(): void;
}

const MEDIA_DIR = withBasePath('/gallery/media/');
const ARROW =
  '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M13.338 4.54405L1.88204 16L0 14.118L11.4546 2.66201H1.35896V0H16V14.641H13.338V4.54405Z" fill="white"/></svg>';

const photo = (path: string) => `<img data-m="${path}" alt="" loading="lazy" draggable="false">`;

/**
 * Brings the Gallery sections inside `root` to life: fills the repeated content, then wires
 * the scroll animations, the 3D project ring, the athlete slider, the cursor image trail,
 * the FAQ and the form. Sections that are not in the markup are skipped, so the same engine
 * serves the Works page and the two blocks under the 3D service hero.
 * Everything it creates is undone by `destroy`.
 */
export const mountGallery = (root: HTMLElement, opts: GalleryOptions): GalleryApp => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cleanups: (() => void)[] = [];
  let destroyed = false;

  const $ = <T extends HTMLElement = HTMLElement>(sel: string, el: ParentNode = root) => el.querySelector<T>(sel);
  const $$ = <T extends HTMLElement = HTMLElement>(sel: string, el: ParentNode = root) => Array.from(el.querySelectorAll<T>(sel));
  const slot = (name: string) => $(`[data-slot="${name}"]`);

  const listen = (target: EventTarget, type: string, fn: EventListener, options?: AddEventListenerOptions) => {
    target.addEventListener(type, fn, options);
    cleanups.push(() => target.removeEventListener(type, fn, options));
  };
  const tick = (fn: gsap.TickerCallback) => {
    gsap.ticker.add(fn);
    cleanups.push(() => gsap.ticker.remove(fn));
  };

  /* ---------- Photos: /gallery/media/<file> first, then the original uploads folder ---------- */

  const hydrateMedia = (scope: ParentNode = root) => {
    scope.querySelectorAll<HTMLImageElement>('img[data-m]:not([data-ready])').forEach((el) => {
      el.dataset.ready = '1';
      const path = el.dataset.m ?? '';
      const sources = [MEDIA_DIR + path.split('/').pop(), REMOTE_UPLOADS + path];
      let i = 0;
      el.addEventListener('error', () => {
        i += 1;
        if (i < sources.length) el.src = sources[i];
        else el.classList.add('is-missing');
      });
      el.src = sources[0];
    });
  };

  /* ---------- Repeated content ---------- */

  const filled: HTMLElement[] = [];
  const fill = (name: string, html: () => string) => {
    const el = slot(name);
    if (!el) return;
    el.innerHTML = html();
    filled.push(el);
  };

  const personCard = (name: string, src: string, href: string, role?: string, mono = false) => `
    <a class="person" href="${href}">
      <div class="person__img ${mono ? 'bw' : ''}">${photo(src)}<div class="person__over">${ARROW}<b>Learn more</b><i></i></div></div>
      <div class="person__meta"><span>${name}</span>${role ? `<span>${role}</span>` : ''}</div>
    </a>`;

  fill('selection', () =>
    selection
      .map(
        (c) => `
    <a class="sel-card" href="${c.href}">
      <span class="sel-card__panel" style="background:${c.color}">
        ${c.mark ? `<img class="sel-card__mark" src="${c.mark}" alt="">` : '<span class="sel-card__mark"></span>'}
        <span class="sel-card__title">${c.title}</span>
        <span class="sel-card__desc">${c.desc}</span>
      </span>
      <span class="sel-card__cover">${c.src ? `<img src="${c.src}" alt="" draggable="false">` : photo(c.img ?? '')}</span>
    </a>`,
      )
      .join(''),
  );

  // 12 panels around the ring: odd panels hold two projects, even panels one (18 in total)
  fill('ring', () => {
    let p = 0;
    let html = '';
    for (let i = 0; i < 12; i += 1) {
      html += '<div class="carousel__panel">';
      for (let j = 0; j < (i % 2 === 0 ? 2 : 1); j += 1) {
        const [src, title, href] = projects[p % projects.length];
        p += 1;
        html += `<a class="carousel__item" href="${LINK_BASE}${href}">${photo(src)}<span class="carousel__title">${title}</span><span class="carousel__over">${ARROW}Learn more</span></a>`;
      }
      html += '</div>';
    }
    return html;
  });

  fill('cards', () =>
    services
      .map(
        (s) => `
    <a class="card" href="#contact">
      <div class="card__bg">${photo(s.img)}</div>
      <div class="card__content"><div class="card__text body"><p>${s.text}</p><ul>${s.points.map((x) => `<li>${x}</li>`).join('')}</ul></div></div>
      <div class="card__over"><h3 class="t-32">${s.title}</h3></div>
    </a>`,
      )
      .join(''),
  );

  fill('team', () =>
    team.map(([name, role, src, slug]) => `<div class="slide">${personCard(name, src, `${LINK_BASE}/team/${slug}/`, role, true)}</div>`).join(''),
  );

  fill('accordion', () =>
    faq
      .map(
        ([q, a]) => `
    <div class="acc">
      <button class="acc__head" type="button" aria-expanded="false"><span>${q}</span><i class="acc__icon"></i></button>
      <div class="acc__body"><div class="body">${a.map((p) => `<p>${p}</p>`).join('')}</div></div>
    </div>`,
      )
      .join(''),
  );

  cleanups.push(() => filled.forEach((el) => (el.innerHTML = '')));

  /* ---------- Text splitting (undone on destroy) ---------- */

  const originals: [HTMLElement, string][] = [];
  const remember = (el: HTMLElement) => originals.push([el, el.innerHTML]);
  cleanups.push(() => originals.forEach(([el, html]) => (el.innerHTML = html)));

  const splitWords = (el: HTMLElement) => {
    remember(el);
    const out: HTMLElement[] = [];
    const walk = (node: Node) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === Node.TEXT_NODE) {
          const frag = document.createDocumentFragment();
          (n.textContent ?? '').split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(' '));
              return;
            }
            const s = document.createElement('span');
            s.className = 'w';
            s.textContent = part;
            frag.appendChild(s);
            out.push(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === Node.ELEMENT_NODE && (n as Element).tagName !== 'BR') walk(n);
      });
    };
    walk(el);
    return out;
  };

  const splitChars = (el: HTMLElement) => {
    remember(el);
    const words = (el.textContent ?? '').trim().split(/\s+/);
    el.innerHTML = words
      .map((w) => `<span class="wd">${Array.from(w).map((c) => `<span class="c">${c}</span>`).join('')}</span>`)
      .join(' ');
    return $$('.c', el);
  };

  /* ---------- Smooth scroll ---------- */

  let lenis: Lenis | null = null;
  if (opts.smooth) {
    const instance = new Lenis({ lerp: reduced ? 1 : 0.1, wheelMultiplier: 1 });
    lenis = instance;
    instance.on('scroll', ScrollTrigger.update);
    tick((t) => instance.raf(t * 1000));
    document.documentElement.classList.add('gp-active');
    cleanups.push(() => {
      document.documentElement.classList.remove('gp-active');
      instance.destroy();
    });
  }

  // in-page links glide to their section
  listen(root, 'click', (e) => {
    const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    const hash = link?.getAttribute('href') ?? '';
    if (hash.length < 2) return;
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(target, { duration: reduced ? 0 : 1.4 });
    else target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  });

  /* ---------- Scroll animations ----------
     Start/end points, durations and staggers are the original site's own animation config. */

  const reveals = () => {
    // blocks: rise 50px, fade and un-blur in 0.5s once their top passes 95% of the viewport; reversed when scrolled back above it
    $$('.fade-up').forEach((el) => {
      gsap.to(el, {
        opacity: 1,
        y: 0,
        filter: 'blur(0px)',
        duration: 0.5,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 95%', end: 'bottom 0%', toggleActions: 'play none none reverse' },
      });
    });

    // big headings: words sharpen one after another, tied directly to scroll
    $$('[data-words]').forEach((el) => {
      const words = splitWords(el);
      const range = el.dataset.words === 'work' ? { start: 'top 100%', end: 'bottom 80%' } : { start: 'top 95%', end: 'bottom 95%' };
      const tl = gsap.timeline({ scrollTrigger: { trigger: el, ...range, scrub: true } });
      words.forEach((w, i) => tl.to(w, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1 }, i));
    });

    // statement: words fly in from the right with scroll; the fade starts a little after the move
    $$('[data-fly]').forEach((el) => {
      const words = splitWords(el);
      gsap
        .timeline({ scrollTrigger: { trigger: el, start: 'top 120%', end: 'top 30%', scrub: true } })
        .to(words, { x: 0, duration: 1, stagger: { amount: 1 } }, 0)
        .to(words, { opacity: 1, duration: 0.7, stagger: { amount: 1 } }, 0.3);
    });

    // platform paragraph: letters light up one after another with scroll
    $$('[data-chars]').forEach((el) => {
      const chars = splitChars(el);
      gsap.to(chars, {
        opacity: 1,
        duration: 1,
        stagger: 0.1,
        scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 40%', scrub: true },
      });
    });
  };

  const parallax = () => {
    const layer = (target: Element | null, trigger: Element | null, from: gsap.TweenValue, to: gsap.TweenValue) => {
      if (!target || !trigger) return;
      gsap.fromTo(target, { y: from }, { y: to, ease: 'none', scrollTrigger: { trigger, start: 'top bottom', end: 'bottom top', scrub: true } });
    };
    layer($('.about__bg'), $('.about'), () => -0.08 * window.innerHeight, () => 0.08 * window.innerHeight);
    layer($('.work__map'), $('.work'), '-12%', '12%');
    $$('.card').forEach((c) => layer($('.card__bg', c), c, 0, 180));
    layer($('.cta__media img'), $('.cta'), 0, 380);

    // selection cards glide in from the right, one after another, as the section scrolls into view
    const cards = $$('.sel-card');
    if (cards.length) {
      gsap.fromTo(
        cards,
        { x: () => window.innerWidth },
        {
          x: 0,
          ease: 'power3.out',
          duration: 1,
          stagger: 0.18,
          scrollTrigger: { trigger: $('.selection'), start: 'top 92%', end: 'top 18%', scrub: 1, invalidateOnRefresh: true },
        },
      );
    }

    // pitch arcs sweep in, one after another (3 units each, 0.3 apart, over 1.5 viewport heights)
    const arcs = $$('.pitch .arc');
    if (arcs.length) {
      const tl = gsap.timeline({ scrollTrigger: { trigger: $('.pitch'), start: 'top 50%', end: 'top -100%', scrub: true } });
      arcs.forEach((a, i) => tl.fromTo(a, { rotation: -180 }, { rotation: 0, duration: 3, ease: 'sine.out', immediateRender: true }, i * 0.3));
    }
  };

  /* ---------- 3D project ring ---------- */

  const ring = () => {
    const list = slot('ring');
    if (!list) return;
    const panels = $$('.carousel__panel', list);
    const items = $$('.carousel__item', list);
    const step = 360 / panels.length;
    const BASE = 6; // degrees per second at rest: one turn a minute
    // ts is the spin's time scale: 1 = resting speed, negative = reversed (after scrolling up)
    const state = { angle: 0, ts: 15, live: false };

    // each panel turns around a vertical axis half a window-width behind the front of the ring
    const place = () => {
      const R = window.innerWidth / 2;
      panels.forEach((p, i) => {
        const deg = i * step + state.angle;
        const rad = (deg * Math.PI) / 180;
        p.style.transform = `translate3d(${(R * Math.sin(rad)).toFixed(2)}px, 0px, ${(-R + R * Math.cos(rad)).toFixed(2)}px) rotateY(${deg.toFixed(3)}deg)`;
      });
    };
    place();
    gsap.set(list, { scale: 0.5, rotation: 12 });
    gsap.set(items, { autoAlpha: 0 });

    let lastY = window.scrollY;
    let visible = true;
    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting), { rootMargin: '50% 0px' });
    io.observe(list);
    cleanups.push(() => io.disconnect());

    tick((_time, delta) => {
      const dt = Math.max(delta, 1) / 1000;
      const y = window.scrollY;
      const v = (y - lastY) / dt; // px per second
      lastY = y;
      if (state.live && Math.abs(v) > 1) {
        // scrolling drives the spin (down = forwards, up = backwards), then it eases back to rest in that direction
        const ts = gsap.utils.clamp(-60, 60, v * 0.01);
        state.ts = ts;
        gsap.to(state, { ts: ts < 0 ? -1 : 1, duration: 1.2, ease: 'power1.out', overwrite: true });
      }
      state.angle = (state.angle - BASE * state.ts * dt) % 360;
      if (visible) place(); // keep time while off screen, but skip the style writes
    });
    cleanups.push(() => gsap.killTweensOf(state));

    gsap
      .timeline({
        scrollTrigger: { trigger: list, start: 'top 80%', once: true },
        onComplete: () => {
          state.live = true;
        },
      })
      .to(state, { ts: 1, duration: 2, ease: 'expo.inOut' }, 0)
      .to(list, { scale: 1, rotation: 5, duration: 1.2, ease: 'expo.inOut' }, 0)
      .to(items, { autoAlpha: 1, duration: 0.5, ease: 'expo.inOut', stagger: { amount: 0.8, from: 'random' } }, 0);
  };

  /* ---------- Athlete slider (centred, looping) ---------- */

  const athleteSlider = () => {
    const box = slot('slider');
    if (!box) return;
    const W = 300;
    let n = athletes.length;
    let index = 0;
    let timer: ReturnType<typeof setInterval> | undefined;
    let track: HTMLElement | null = null;
    let dots: HTMLElement[] = [];
    let down = false;
    let startX = 0;
    let base = 0;
    let moved = 0;

    const x = (i: number) => box.clientWidth / 2 - W / 2 - (i + n) * W;
    const go = (i: number, animate = true) => {
      if (!track) return;
      index = i;
      gsap.to(track, {
        x: x(index),
        duration: animate && !reduced ? 0.5 : 0, // original: 500ms, linear
        ease: 'none',
        overwrite: true,
        onComplete: () => {
          if (index >= n || index < 0) {
            index = ((index % n) + n) % n;
            gsap.set(track, { x: x(index) });
          }
        },
      });
      const active = ((index % n) + n) % n;
      dots.forEach((d, k) => d.classList.toggle('is-active', k === active));
    };
    // original: advances every 5s, and stops for good once the visitor drags or clicks a dot
    const stop = () => clearInterval(timer);
    const auto = () => {
      stop();
      if (!reduced) timer = setInterval(() => go(index + 1), 5000);
    };

    const render = (list: Athlete[]) => {
      if (track) gsap.killTweensOf(track);
      n = list.length;
      const slides = list.map(([name, src, slug]) => `<div class="slide">${personCard(name, src, `${LINK_BASE}/athletes/${slug}/`)}</div>`).join('');
      box.innerHTML = `<div class="slider__track">${slides.repeat(3)}</div><div class="dots">${list.map(() => '<span></span>').join('')}</div>`;
      const el = $('.slider__track', box)!;
      track = el;
      dots = $$('.dots span', box);
      dots.forEach((d, k) =>
        d.addEventListener('click', () => {
          stop();
          go(k);
        }),
      );
      el.addEventListener('pointerdown', (e) => {
        down = true;
        moved = 0;
        startX = e.clientX;
        base = Number(gsap.getProperty(el, 'x'));
        stop();
        gsap.killTweensOf(el);
      });
      el.addEventListener('click', (e) => {
        if (Math.abs(moved) > 6) e.preventDefault();
      });
      el.addEventListener('dragstart', (e) => e.preventDefault());
      hydrateMedia(box);
      go(0, false);
      auto();
    };

    listen(window, 'pointermove', (e) => {
      if (!down || !track) return;
      moved = (e as PointerEvent).clientX - startX;
      gsap.set(track, { x: base + moved });
    });
    listen(window, 'pointerup', () => {
      if (!down) return;
      down = false;
      go(index - Math.round(moved / W));
    });
    listen(window, 'resize', () => go(index, false));
    cleanups.push(() => {
      stop();
      if (track) gsap.killTweensOf(track);
      box.innerHTML = '';
    });

    render(athletes);

    const tabs = $$('[data-tab]');
    tabs.forEach((tab) =>
      listen(tab, 'click', () => {
        if (tab.classList.contains('is-active')) return;
        tabs.forEach((t) => {
          t.classList.toggle('is-active', t === tab);
          t.setAttribute('aria-pressed', String(t === tab));
        });
        // original: the new list swaps in at once and fades up over 500ms
        render(tab.dataset.tab === 'exclusive' ? athletes.filter((a) => a[3]) : athletes);
        box.classList.remove('is-fading');
        void box.offsetWidth;
        box.classList.add('is-fading');
      }),
    );
  };

  /* ---------- Cursor image trail (platform section) ----------
     A port of the original's script: every 180px the cursor travels (anywhere on the page) a new image
     pops in at the cursor's window position inside this section, tilted at random, then shrinks away. */

  const imageTrail = () => {
    const zone = $('[data-trail]');
    if (!zone || reduced || matchMedia('(hover: none)').matches) return;
    const FADE_IN = 0.4;
    const FADE_OUT_DELAY = 0.3;
    const FADE_OUT = 2.0;
    const MAX_ACTIVE = 16;

    // warm the images up front so the first pass of the cursor never shows an empty frame
    const resolved: Record<string, string> = {};
    const warm = document.createElement('div');
    warm.innerHTML = trail.map((path) => `<img data-m="${path}" alt="">`).join('');
    warm.querySelectorAll('img').forEach((im) =>
      im.addEventListener('load', () => {
        if (im.dataset.m) resolved[im.dataset.m] = im.src;
      }),
    );
    hydrateMedia(warm);

    let index = 0;
    let lastX: number | null = null;
    let lastY: number | null = null;
    let threshold = 180;
    let halfW = 120;
    let halfH = 90;
    const active = new Set<HTMLImageElement>();
    const responsive = () => {
      const mobile = window.innerWidth < 900;
      threshold = mobile ? 100 : 180;
      halfW = mobile ? 80 : 120;
      halfH = mobile ? 60 : 90;
    };
    responsive();
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    listen(window, 'resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(responsive, 150);
    });

    let px = 0;
    let py = 0;
    let needsCheck = false;
    listen(
      window,
      'mousemove',
      (e) => {
        px = (e as MouseEvent).clientX;
        py = (e as MouseEvent).clientY;
        needsCheck = true;
      },
      { passive: true },
    );

    const drop = (el: HTMLImageElement) => {
      gsap.killTweensOf(el);
      el.remove();
      active.delete(el);
    };
    const spawn = (x: number, y: number) => {
      if (active.size >= MAX_ACTIVE) {
        const first = active.values().next().value;
        if (first) drop(first);
      }
      const el = document.createElement('img');
      el.className = 'trail-img';
      el.alt = '';
      const path = trail[index];
      index = (index + 1) % trail.length;
      if (resolved[path]) el.src = resolved[path];
      else el.dataset.m = path;
      zone.appendChild(el);
      hydrateMedia(zone);
      gsap.set(el, { x: x - halfW, y: y - halfH, scale: 0, opacity: 0, rotation: gsap.utils.random(-20, 20), force3D: true });
      active.add(el);
      gsap.to(el, { scale: 1, opacity: 1, duration: FADE_IN, ease: 'power2.out' });
      gsap.to(el, { scale: 0.2, opacity: 0, duration: FADE_OUT, delay: FADE_OUT_DELAY, ease: 'power2.in', onComplete: () => drop(el) });
    };

    tick(() => {
      if (!needsCheck) return;
      needsCheck = false;
      if (lastX === null || lastY === null || Math.hypot(px - lastX, py - lastY) > threshold) {
        spawn(px, py);
        lastX = px;
        lastY = py;
      }
    });
    cleanups.push(() => {
      clearTimeout(resizeTimer);
      Array.from(active).forEach(drop);
    });
  };

  /* ---------- FAQ ---------- */

  const accordion = () => {
    const items = $$('.acc');
    const set = (item: HTMLElement, open: boolean) => {
      item.classList.toggle('is-open', open);
      $('.acc__head', item)?.setAttribute('aria-expanded', String(open));
      gsap.to($('.acc__body', item), {
        height: open ? 'auto' : 0,
        duration: reduced ? 0 : 0.45,
        ease: 'power2.inOut',
        onComplete: () => ScrollTrigger.refresh(),
      });
    };
    items.forEach((item) => {
      const head = $('.acc__head', item);
      if (!head) return;
      listen(head, 'click', () => {
        const open = !item.classList.contains('is-open');
        items.forEach((o) => {
          if (o !== item && o.classList.contains('is-open')) set(o, false);
        });
        set(item, open);
      });
    });
    cleanups.push(() => items.forEach((item) => gsap.killTweensOf($('.acc__body', item))));
  };

  /* ---------- Contact form (not connected to a mail service yet) ---------- */

  const contactForm = () => {
    const form = $<HTMLFormElement>('[data-form]');
    const note = $('[data-form-note]');
    if (!form || !note) return;
    listen(form, 'submit', (e) => {
      e.preventDefault();
      note.hidden = false;
      note.textContent = form.checkValidity()
        ? 'Thanks — this form is not connected to a mail service yet.'
        : 'Please fill in your name and email and accept the privacy policy.';
    });
  };

  /* ---------- Go ---------- */

  hydrateMedia();
  root.classList.add('gp-on'); // switches on the animation start states
  cleanups.push(() => root.classList.remove('gp-on'));

  // Tweens and ScrollTriggers created through the context are reverted together on destroy.
  const ctx = gsap.context(() => {
    ring();
  }, root);
  cleanups.push(() => ctx.revert());

  athleteSlider();
  imageTrail();
  accordion();
  contactForm();

  // Text is split and measured once the fonts are in, so line breaks and trigger points are final.
  const start = () => {
    if (destroyed) return;
    ctx.add(() => {
      reveals();
      parallax();
    });
    ScrollTrigger.refresh();
  };
  (document.fonts?.ready ?? Promise.resolve()).then(start);
  listen(window, 'load', () => ScrollTrigger.refresh());

  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      // newest first: animations are reverted before the markup they touch is restored
      for (const fn of cleanups.reverse()) fn();
    },
  };
};
