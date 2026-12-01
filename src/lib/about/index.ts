import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

/*
 * fragment.im's appear easing, sampled from the live page (opacity of the headline every ~40ms,
 * time and value normalised to 0–1). Linear interpolation between these points reproduces the curve.
 */
const FRAGMENT_CURVE: [number, number][] = [
  [0, 0], [0.068, 0.11], [0.091, 0.17], [0.114, 0.27], [0.136, 0.34], [0.159, 0.42], [0.18, 0.47], [0.202, 0.54],
  [0.223, 0.58], [0.245, 0.63], [0.267, 0.66], [0.289, 0.69], [0.311, 0.72], [0.332, 0.75], [0.354, 0.77], [0.38, 0.8],
  [0.402, 0.82], [0.425, 0.84], [0.46, 0.86], [0.492, 0.88], [0.514, 0.9], [0.559, 0.92], [0.616, 0.94], [0.662, 0.96],
  [0.718, 0.97], [0.798, 0.99], [1, 1],
];
const FRAGMENT_EASE = (t: number) => {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  let i = 1;
  while (FRAGMENT_CURVE[i][0] < t) i += 1;
  const [t0, v0] = FRAGMENT_CURVE[i - 1];
  const [t1, v1] = FRAGMENT_CURVE[i];
  return v0 + ((t - t0) / (t1 - t0)) * (v1 - v0);
};

export interface AboutApp {
  destroy(): void;
}

/** Height reserved for the floating navbar: the bouncing video window never goes under it. */
const NAV_CLEARANCE = 88;
const PHONE = "(max-width: 760px)";

/**
 * Brings the About page to life: smooth scroll, the hero intro and depth-parallax portrait,
 * and the "Work that moves" deck (pinned scroll timeline, bouncing video window, glass
 * background, card tilt and the video that follows the cursor).
 * Timings and values follow the two reference sites' own code. Everything is undone by `destroy`.
 */
export const mountAbout = (root: HTMLElement): AboutApp => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const phone = matchMedia(PHONE).matches;
  const cleanups: (() => void)[] = [];
  let destroyed = false;

  const $ = <T extends Element = HTMLElement>(sel: string, scope: ParentNode = root) => scope.querySelector<T>(sel);
  const $$ = <T extends Element = HTMLElement>(sel: string, scope: ParentNode = root) => Array.from(scope.querySelectorAll<T>(sel));
  const listen = (target: EventTarget, type: string, fn: EventListener, opts?: AddEventListenerOptions) => {
    target.addEventListener(type, fn, opts);
    cleanups.push(() => target.removeEventListener(type, fn, opts));
  };
  const frame = (fn: (t: number) => void) => {
    let id = 0;
    const loop = (t: number) => {
      id = requestAnimationFrame(loop);
      fn(t);
    };
    return {
      start: () => {
        if (!id) id = requestAnimationFrame(loop);
      },
      stop: () => {
        cancelAnimationFrame(id);
        id = 0;
      },
    };
  };

  /* ---------- Smooth scroll ---------- */

  // twohalves.co's own settings
  const lenis = new Lenis({ lerp: reduced ? 1 : 0.14, smoothWheel: true, wheelMultiplier: 1.05, touchMultiplier: 1.4 });
  lenis.on("scroll", ScrollTrigger.update);
  const raf = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(raf);
  document.documentElement.classList.add("ab-active");
  cleanups.push(() => {
    gsap.ticker.remove(raf);
    lenis.destroy();
    document.documentElement.classList.remove("ab-active", "peeking");
  });

  // Tweens and ScrollTriggers created in here are reverted together on destroy.
  const ctx = gsap.context(() => {}, root);
  cleanups.push(() => ctx.revert());

  /* ---------- Hero intro (fragment.im timings) ---------- */

  const intro = () => {
    const els = $$("[data-intro]");
    els.forEach((el) => (el.style.animation = "none")); // the script owns the reveal from here
    if (reduced) {
      gsap.set(els, { opacity: 1 });
      return;
    }
    const rise = (sel: string, delay: number, duration: number, scale: number) =>
      gsap.fromTo($$(sel), { opacity: 0, y: 16, scale }, { opacity: 1, y: 0, scale: 1, duration, delay, ease: FRAGMENT_EASE });
    gsap.fromTo($(".ab-hero__media"), { opacity: 0, scale: 0.95 }, { opacity: 1, scale: 1, duration: 3.6, ease: FRAGMENT_EASE });
    rise('[data-intro="label"]', 0.1, 0.95, 0.95);
    rise('[data-intro="title"]', 0.3, 1.9, 0.98);
    rise('[data-intro="text"]', 0.42, 1.9, 0.98);
    rise('[data-intro="line"]', 0.77, 0.95, 0.97);
    $$('[data-intro="fact"]').forEach((el, i) =>
      gsap.fromTo(el, { opacity: 0, y: 16, scale: 0.95 }, { opacity: 1, y: 0, scale: 1, duration: 0.95, delay: 1.07 + i * 0.1, ease: FRAGMENT_EASE }),
    );
  };

  /* ---------- Depth-parallax portrait (fragment.im shader) ---------- */

  const portrait = () => {
    const box = $<HTMLElement>("[data-portrait]");
    const canvas = box?.querySelector("canvas");
    const photoEl = box?.querySelector("img");
    if (!box || !canvas || !photoEl) return;
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false, premultipliedAlpha: false });
    if (!gl) return; // the plain photo stays visible

    const vert = `
attribute vec2 position;
varying vec2 screenUV;
void main() {
  screenUV = vec2(position.x * 0.5 + 0.5, 0.5 - position.y * 0.5);
  gl_Position = vec4(position, 0.0, 1.0);
}`;
    const fragSrc = `
precision highp float;
varying vec2 screenUV;
uniform sampler2D photograph;
uniform sampler2D sceneDepth;
uniform vec2 uvScale;
uniform vec2 uvOffset;
uniform vec2 movement;
uniform vec2 translation;
uniform vec2 anchor;
float displacement(vec2 uv) {
  float d = texture2D(sceneDepth, clamp(uv, 0.0, 1.0)).r;
  return 1.0 - exp(-max(d - 0.12, 0.0) / 0.68);
}
void main() {
  float anchorDepth = displacement(anchor);
  vec2 uv = screenUV * uvScale + uvOffset - translation;
  vec2 sourceUV = uv - movement * (displacement(uv) - anchorDepth);
  sourceUV = uv - movement * (displacement(sourceUV) - anchorDepth);
  if (sourceUV.x < 0.0 || sourceUV.x > 1.0 || sourceUV.y < 0.0 || sourceUV.y > 1.0) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
  } else {
    gl_FragColor = vec4(texture2D(photograph, sourceUV).rgb, 1.0);
  }
}`;
    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const program = gl.createProgram()!;
    gl.attachShader(program, shader(gl.VERTEX_SHADER, vert));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragSrc));
    gl.bindAttribLocation(program, 0, "position");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const u = (name: string) => gl.getUniformLocation(program, name);
    const uScale = u("uvScale");
    const uOffset = u("uvOffset");
    const uMove = u("movement");
    const uShift = u("translation");
    const [ax, ay] = (box.dataset.anchor ?? "0.5,0.3").split(",").map(Number);
    gl.uniform2f(u("anchor"), ax, ay);
    gl.uniform1i(u("photograph"), 0);
    gl.uniform1i(u("sceneDepth"), 1);

    const texture = (unit: number, img: HTMLImageElement) => {
      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    };
    const load = (src: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });

    let aspect = 1;
    const size = () => {
      const r = box.getBoundingClientRect();
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      // cover-fit the photo into the box
      const boxA = r.width / Math.max(1, r.height);
      let sx = 1;
      let sy = 1;
      if (aspect > boxA) sx = boxA / aspect;
      else sy = aspect / boxA;
      gl.uniform2f(uScale, sx, sy);
      gl.uniform2f(uOffset, (1 - sx) / 2, (1 - sy) / 2);
    };

    // cursor across the whole window: x drives ±5% sideways sway and 1% shift, y drives ±2.5%
    const target = { x: 0, y: 0 };
    const cur = { x: 0, y: 0 };
    listen(
      window,
      "pointermove",
      (e) => {
        const ev = e as PointerEvent;
        target.x = (ev.clientX / window.innerWidth) * 2 - 1;
        target.y = (ev.clientY / window.innerHeight) * 2 - 1;
        loop.start();
      },
      { passive: true },
    );

    let last = 0;
    const draw = () => {
      gl.uniform2f(uMove, 0.05 * cur.x, 0.025 * cur.y);
      gl.uniform2f(uShift, 0.01 * cur.x, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const loop = frame((t) => {
      const dt = Math.min(0.1, (t - (last || t)) / 1000);
      last = t;
      const k = reduced ? 1 : 1 - Math.exp(-dt / 0.2); // eases in with a 0.2s time constant
      cur.x += (target.x - cur.x) * k;
      cur.y += (target.y - cur.y) * k;
      draw();
      if (Math.abs(target.x - cur.x) < 1e-4 && Math.abs(target.y - cur.y) < 1e-4) {
        loop.stop();
        last = 0;
      }
    });
    cleanups.push(() => loop.stop());

    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) loop.stop();
      else loop.start();
    });
    io.observe(box);
    cleanups.push(() => io.disconnect());

    Promise.all([load(photoEl.currentSrc || photoEl.src), load(box.dataset.depth ?? "")])
      .then(([photo, depth]) => {
        if (destroyed) return;
        aspect = photo.naturalWidth / photo.naturalHeight;
        texture(0, photo);
        texture(1, depth);
        size();
        draw();
        box.classList.add("is-gl");
        if (visible) loop.start();
      })
      .catch(() => {
        /* missing depth map: keep the plain photo */
      });

    const ro = new ResizeObserver(() => {
      size();
      draw();
    });
    ro.observe(box);
    cleanups.push(() => {
      ro.disconnect();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    });
  };

  /* ---------- "Work that moves" (twohalves.co) ---------- */

  const work = () => {
    const sec = $<HTMLElement>(".wk");
    if (!sec) return;
    const stage = $<HTMLElement>(".wk-stage", sec)!;
    const back = $<HTMLElement>(".wk-back", sec)!;
    const win = $<HTMLElement>(".wk-window", sec)!;
    const cards = $$<HTMLElement>(".wk-card", sec);
    const dims = cards.map((c) => $<HTMLElement>(".wk-dim", c)!);

    // the title words and every card's labels type themselves in as they come into view
    if (!reduced) typewriter(sec, [...$$(".wk-title > span:not(.wk-window)", sec), ...$$(".wk-meta > span, .wk-name, .wk-arrow", sec)]);

    // the deck: each card slides in from the right and the ones underneath darken
    const mm = gsap.matchMedia();
    cleanups.push(() => mm.revert());
    if (!reduced) {
      mm.add("(min-width: 761px)", () => {
        const tl = gsap.timeline({
          defaults: { ease: "power3.out", duration: 1 },
          scrollTrigger: {
            trigger: stage,
            start: "top top",
            pin: true,
            scrub: 0.6,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            end: () => `+=${window.innerHeight * (0.8 * (0.45 + cards.length) + 0.35)}`,
            onUpdate: () => {
              cards.forEach((card, i) => {
                const covered = tl.time() > 0.45 + i + 1.05 ? "1" : "0";
                if (card.dataset.covered !== covered) card.dataset.covered = covered;
              });
            },
          },
        });
        cards.forEach((card, i) => {
          tl.fromTo(card, { x: () => window.innerWidth - card.offsetLeft + 40 }, { x: 0 }, 0.45 + i);
          for (let j = 0; j < i; j += 1) {
            tl.to(dims[j], { opacity: Math.min(0.62, 0.16 * (i - j)), duration: 0.7, ease: "power1.out" }, 0.45 + i + 0.3);
          }
        });
        tl.to({}, { duration: 0.35 / 0.8 });
        return () => cards.forEach((c) => delete c.dataset.covered);
      });
    }

    // one video plays in the window at a time
    const windowVideos = $$<HTMLVideoElement>("video", win);
    const showWindowVideo = (index: number) => {
      windowVideos.forEach((v, i) => {
        if (i === index) {
          if (v.preload === "none") {
            v.preload = "auto";
            v.load();
          }
          v.currentTime = 0;
          v.play().catch(() => {});
          v.classList.add("is-on");
        } else if (v.classList.contains("is-on")) {
          v.classList.remove("is-on");
          window.setTimeout(() => v.pause(), 800);
        }
      });
    };

    if (!reduced) bounce(win, back, showWindowVideo, windowVideos.length, phone ? 0 : NAV_CLEARANCE);
    if (!phone && !reduced) glass($<HTMLCanvasElement>(".wk-glass", sec));
    if (finePointer && !phone && !reduced) {
      tilt(cards);
      peek(sec, $<HTMLElement>(".wk-peek", sec), win);
    }
    cleanups.push(() => windowVideos.forEach((v) => v.pause()));
  };

  /**
   * twohalves.co's typewriter, ported: each block types one character at a time
   * (step = clamp(min(max(clamp(fontSize/2, 9, 38), 260/chars), 1000/chars), 4, 38) ms), every
   * character fades in over 150ms, blocks in the same section queue one after another with a 90ms
   * pause, and a caret follows the text and blinks for 1.25s at the end. A block starts once it is
   * 9% inside the viewport (or fully visible). The original text nodes are put back when it is done.
   */
  const typewriter = (lane: HTMLElement, blocks: HTMLElement[]) => {
    type Run = {
      el: HTMLElement;
      units: HTMLElement[];
      swaps: [Text, HTMLElement][];
      start: number;
      at: number[];
      ink: number[];
      on: number;
      inked: number;
      caret: HTMLElement | null;
      next: boolean | null;
      end: number;
    };
    const runs = new Set<Run>();
    let laneUntil = 0;
    const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
    const graphemes = (s: string) => {
      const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: object) => { segment(s: string): Iterable<{ segment: string }> } }).Segmenter;
      return Seg ? Array.from(new Seg(undefined, { granularity: "grapheme" }).segment(s), (g) => g.segment) : Array.from(s);
    };
    const stepFor = (el: HTMLElement, total: number) =>
      clamp(Math.min(Math.max(clamp(0.5 * (parseFloat(getComputedStyle(el).fontSize) || 16), 9, 38), 260 / total), 1000 / total), 4, 38);

    const split = (block: HTMLElement) => {
      const units: HTMLElement[] = [];
      const swaps: [Text, HTMLElement][] = [];
      const walk = (node: Node) => {
        Array.from(node.childNodes).forEach((n) => {
          if (n.nodeType === Node.TEXT_NODE) {
            const text = n as Text;
            if (!text.data.trim()) return;
            const wrap = document.createElement("tw-t");
            let space = "";
            for (const g of graphemes(text.data)) {
              if (!g.trim()) {
                space += g;
                continue;
              }
              if (space) {
                wrap.append(space);
                space = "";
              }
              const c = document.createElement("tw-c");
              c.textContent = g;
              wrap.append(c);
              units.push(c);
            }
            if (space) wrap.append(space);
            text.replaceWith(wrap);
            swaps.push([text, wrap]);
          } else if (n.nodeType === Node.ELEMENT_NODE) walk(n);
        });
      };
      walk(block);
      return { units, swaps };
    };
    const restore = (run: Run) => {
      for (const [text, wrap] of run.swaps) if (wrap.parentNode) wrap.replaceWith(text);
    };
    const caretEl = () => {
      const k = document.createElement("tw-k");
      k.setAttribute("aria-hidden", "true");
      return k;
    };
    const finish = (run: Run) => {
      runs.delete(run);
      run.caret?.remove();
      restore(run);
      run.el.dataset.tw = "done";
    };

    const tickFn = () => {
      const now = performance.now();
      for (const run of runs) {
        if (now < run.start) continue;
        const n = run.units.length;
        const elapsed = now - run.start;
        let on = run.on;
        while (on < n && run.at[on] <= elapsed) on += 1;
        if (on > run.on) {
          run.on = on;
          const lastChar = run.units[on - 1];
          if (!run.caret) run.caret = caretEl();
          if (lastChar.nextSibling !== run.caret) lastChar.after(run.caret);
        }
        for (let i = run.inked; i < run.on; i += 1) {
          const r = Math.min(1, (elapsed - run.at[i]) / run.ink[i]);
          const u = run.units[i];
          if (r >= 1) {
            u.style.opacity = "1";
            if (i === run.inked) run.inked += 1;
          } else u.style.opacity = (1 - (1 - r) * (1 - r)).toFixed(3);
        }
        if (run.on === n && run.next === null) {
          run.next = false;
          for (const other of runs) {
            if (other !== run && other.on < other.units.length && other.start < now + 400) {
              run.next = true;
              break;
            }
          }
          if (run.next) {
            run.caret?.remove();
            run.caret = null;
          }
        }
        if (run.inked >= n) {
          if (!run.end) {
            run.end = run.next ? now : now + 1250;
            if (run.caret) run.caret.dataset.blink = "1";
          }
          if (now >= run.end) finish(run);
        }
      }
      if (!runs.size) {
        gsap.ticker.remove(tickFn);
        ticking = false;
      }
    };
    let ticking = false;
    const ensureTicking = () => {
      if (!ticking) {
        ticking = true;
        gsap.ticker.add(tickFn);
      }
    };

    const start = (els: HTMLElement[], now = performance.now()) => {
      const ordered = els.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
      const parts = ordered.map((el) => ({ el, ...split(el) })).filter((p) => {
        if (!p.units.length) p.el.dataset.tw = "done";
        return p.units.length > 0;
      });
      const steps = parts.map((p) => stepFor(p.el, p.units.length));
      const scale = Math.min(1, 2400 / Math.max(1, parts.reduce((sum, p, i) => sum + p.units.length * steps[i] + 90, 0)));
      let t = Math.max(now, Math.min(laneUntil, now + 1000));
      parts.forEach((p, i) => {
        const step = Math.max(4, steps[i] * scale);
        p.el.dataset.tw = "go";
        runs.add({
          el: p.el,
          units: p.units,
          swaps: p.swaps,
          start: t,
          at: p.units.map((_, k) => k * step),
          ink: p.units.map(() => 150),
          on: 0,
          inked: 0,
          caret: null,
          next: null,
          end: 0,
        });
        t += p.units.length * step + 90 * scale;
      });
      laneUntil = t;
      if (runs.size) ensureTicking();
    };

    blocks.forEach((b) => (b.dataset.tw = "wait"));
    const onSeen: IntersectionObserverCallback = (entries, observer) => {
      const now = performance.now();
      const ready: HTMLElement[] = [];
      entries.forEach((entry) => {
        const el = entry.target as HTMLElement;
        if (!entry.isIntersecting || (observer === full && entry.intersectionRatio < 0.99) || el.dataset.tw !== "wait") return;
        near.unobserve(el);
        full.unobserve(el);
        ready.push(el);
      });
      if (ready.length) start(ready, now);
    };
    const near = new IntersectionObserver(onSeen, { rootMargin: "0px 0px -9% 0px" });
    const full = new IntersectionObserver(onSeen, { threshold: 1 });
    blocks.forEach((b) => {
      near.observe(b);
      full.observe(b);
    });
    void lane;
    cleanups.push(() => {
      near.disconnect();
      full.disconnect();
      gsap.ticker.remove(tickFn);
      Array.from(runs).forEach(finish);
      blocks.forEach((b) => delete b.dataset.tw);
    });
  };

  /**
   * The window inside the title drifts like an old screensaver: it starts once the title is 60% in view,
   * waits 0.9s, then moves at max(90px, 11% of the width) per second, bouncing off the edges with a slight
   * sway. Every bounce cuts to the next video.
   */
  const bounce = (el: HTMLElement, box: HTMLElement, show: (i: number) => void, count: number, top: number) => {
    const cos = Math.cos((5 * Math.PI) / 180);
    const sin = Math.sin((5 * Math.PI) / 180);
    const s = { x: 0, y: 0, vx: Math.random() < 0.5 ? -1 : 1, vy: -1, w: 0, h: 0, sx: 0, sy: 0 };
    let last = 0;
    let startedAt = 0;
    let cooldown = 0;
    let index = 0;
    let running = false;
    let sway = 0;

    const measure = () => {
      el.style.transform = "";
      const b = box.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      s.w = r.width;
      s.h = r.height;
      s.sx = s.x = r.left - b.left + r.width / 2;
      s.sy = s.y = r.top - b.top + r.height / 2;
    };
    const loop = frame((t) => {
      const dt = Math.min(0.05, (t - (last || t)) / 1000);
      last = t;
      const moving = t - startedAt > 900;
      if (moving) {
        const w = box.clientWidth;
        const h = box.clientHeight;
        const speed = Math.max(90, 0.11 * w);
        const hw = (s.w * cos + s.h * sin) / 2;
        const hh = (s.h * cos + s.w * sin) / 2;
        s.x += s.vx * speed * dt;
        s.y += s.vy * speed * dt;
        let hit = false;
        if (s.x - hw <= 0) {
          s.x = hw;
          s.vx = 1;
          hit = true;
        } else if (s.x + hw >= w) {
          s.x = w - hw;
          s.vx = -1;
          hit = true;
        }
        if (s.y - hh <= top) {
          s.y = top + hh;
          s.vy = 1;
          hit = true;
        } else if (s.y + hh >= h) {
          s.y = h - hh;
          s.vy = -1;
          hit = true;
        }
        if (hit && t > cooldown) {
          cooldown = t + 250;
          index = (index + 1) % count;
          show(index);
        }
      }
      sway += (Number(moving) - sway) * (1 - Math.exp(-5 * dt));
      const rot = 5 * Math.sin(((t - startedAt) / 1000) * 1.1) * sway;
      el.style.transform = `translate3d(${(s.x - s.sx).toFixed(1)}px,${(s.y - s.sy).toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg)`;
    });

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (entry.intersectionRatio >= 0.6 && !running) {
            running = true;
            measure();
            show(index);
            sway = 0;
            startedAt = last = performance.now();
            loop.start();
          }
        } else if (running) {
          running = false;
          loop.stop();
          measure();
          el.querySelectorAll("video").forEach((v) => v.pause());
        }
      },
      { threshold: [0, 0.6] },
    );
    io.observe(box);
    const onResize = () => {
      if (running) {
        measure();
        sway = 0;
        startedAt = performance.now();
      } else measure();
    };
    listen(window, "resize", onResize);
    measure();
    cleanups.push(() => {
      io.disconnect();
      loop.stop();
      el.style.transform = "";
    });
  };

  /** A slow ambient glow drawn behind the deck (twohalves.co's background shader). */
  const glass = (canvas: HTMLCanvasElement | null) => {
    if (!canvas) return;
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
    if (!gl) return;
    const vert = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;
    const fragSrc = `#version 300 es
precision highp float;
uniform vec2 u_res; uniform float u_time; uniform vec3 u_shell;
out vec4 o;
void main() {
  vec2 p = gl_FragCoord.xy;
  float m = min(u_res.x, u_res.y);
  vec2 c = u_res * vec2(0.5 + 0.2 * sin(u_time * 0.05), 0.52 + 0.14 * cos(u_time * 0.037));
  float glow = exp(-dot(p - c, p - c) / (m * m * 0.2));
  float edge = 1.0 - smoothstep(0.25, 1.15, length((p / u_res - 0.5) * vec2(u_res.x / u_res.y, 1.0)));
  o = vec4(u_shell * (0.012 + 0.085 * glow) * (0.55 + 0.45 * edge), 1.0);
}`;
    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const program = gl.createProgram()!;
    gl.attachShader(program, shader(gl.VERTEX_SHADER, vert));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragSrc));
    gl.bindAttribLocation(program, 0, "p");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(program, "u_res");
    const uTime = gl.getUniformLocation(program, "u_time");
    gl.uniform3f(gl.getUniformLocation(program, "u_shell"), 1, 245 / 255, 238 / 255);
    const size = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
    };
    size();
    const t0 = performance.now();
    const loop = frame((t) => {
      gl.uniform1f(uTime, (t - t0) / 1000);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? loop.start() : loop.stop()));
    io.observe(canvas);
    listen(window, "resize", size);
    cleanups.push(() => {
      io.disconnect();
      loop.stop();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    });
  };

  /** Cards lean toward the cursor (±7°, 1300px perspective) and spring back with an elastic ease. */
  const tilt = (cards: HTMLElement[]) => {
    cards.forEach((card) => {
      const link = $<HTMLElement>(".wk-link", card);
      if (!link) return;
      gsap.set(link, { transformPerspective: 1300, transformOrigin: "50% 50%" });
      const to = (prop: string) => gsap.quickTo(link, prop, { duration: 0.55, ease: "power3.out" });
      const rx = to("rotationX");
      const ry = to("rotationY");
      const x = to("x");
      const y = to("y");
      listen(link, "pointermove", (e) => {
        const ev = e as PointerEvent;
        if (ev.pointerType !== "mouse") return;
        const r = link.getBoundingClientRect();
        const px = (ev.clientX - r.left) / r.width - 0.5;
        const py = (ev.clientY - r.top) / r.height - 0.5;
        ry(2 * px * 7);
        rx(-(2 * py * 7));
        x(-(2 * px * 7));
        y(-(2 * py * 7));
        link.style.setProperty("--lx", `${((px + 0.5) * 100).toFixed(1)}%`);
        link.style.setProperty("--ly", `${((py + 0.5) * 100).toFixed(1)}%`);
      });
      listen(link, "pointerleave", () => {
        gsap.to(link, { rotationX: 0, rotationY: 0, x: 0, y: 0, duration: 1.1, ease: "elastic.out(1, 0.45)", overwrite: "auto" });
      });
      cleanups.push(() => gsap.set(link, { clearProps: "transform" }));
    });
  };

  /** Over a card the cursor becomes a small player showing that project's video. */
  const peek = (sec: HTMLElement, box: HTMLElement | null, win: HTMLElement) => {
    if (!box) return;
    const html = document.documentElement;
    const videos = $$<HTMLVideoElement>("video", box);
    const slugs = videos.map((v) => v.dataset.slug);
    const fit = () => {
      const r = win.getBoundingClientRect();
      const radius = parseFloat(getComputedStyle(win).borderTopLeftRadius) || 0;
      const n = Math.min(1.75, (0.23 * window.innerWidth) / Math.max(1, r.width));
      box.style.width = `${r.width * n}px`;
      box.style.height = `${r.height * n}px`;
      box.style.borderRadius = `${radius * n}px`;
    };
    fit();
    gsap.set(box, { xPercent: -50, yPercent: -50, scale: 0.3, autoAlpha: 0 });
    const moveX = gsap.quickTo(box, "x", { duration: 0.42, ease: "expo.out" });
    const moveY = gsap.quickTo(box, "y", { duration: 0.42, ease: "expo.out" });
    let px = -1;
    let py = -1;
    let current = -1;
    let shown = false;
    let pending = 0;

    const hide = () => {
      if (!shown) return;
      shown = false;
      html.classList.remove("peeking");
      gsap.to(box, { scale: 0.3, autoAlpha: 0, duration: 0.28, ease: "power2.in", overwrite: "auto" });
      window.setTimeout(() => {
        if (!shown) videos.forEach((v) => v.pause());
      }, 300);
    };
    const check = () => {
      pending = 0;
      if (px < 0) return hide();
      const card = document.elementFromPoint(px, py)?.closest<HTMLElement>(".wk-card");
      const i = card ? slugs.indexOf(card.dataset.slug) : -1;
      if (i < 0) return hide();
      if (i !== current) {
        current = i;
        videos.forEach((v, k) => {
          if (k === i) {
            if (v.preload !== "auto") {
              v.preload = "auto";
              v.load();
            }
            v.play().catch(() => {});
            v.classList.add("is-on");
          } else if (v.classList.contains("is-on")) {
            v.classList.remove("is-on");
            window.setTimeout(() => {
              if (!v.classList.contains("is-on")) v.pause();
            }, 450);
          }
        });
      }
      if (!shown) {
        shown = true;
        html.classList.add("peeking");
        gsap.set(box, { x: px, y: py });
        gsap.to(box, { scale: 1, autoAlpha: 1, duration: 0.4, ease: "expo.out", overwrite: "auto" });
      }
    };
    const schedule = () => {
      if (!pending) pending = requestAnimationFrame(check);
    };
    listen(
      window,
      "pointermove",
      (e) => {
        const ev = e as PointerEvent;
        if (ev.pointerType !== "mouse") return;
        px = ev.clientX;
        py = ev.clientY;
        moveX(px);
        moveY(py);
        schedule();
      },
      { passive: true },
    );
    listen(window, "scroll", schedule, { passive: true });
    listen(html, "pointerleave", () => {
      px = py = -1;
      hide();
    });
    listen(window, "resize", fit);
    const warm = () => videos.forEach((v) => v.preload === "none" && (v.preload = "metadata"));
    listen(sec, "pointerenter", warm, { once: true });
    cleanups.push(() => {
      cancelAnimationFrame(pending);
      html.classList.remove("peeking");
      videos.forEach((v) => v.pause());
    });
  };

  /* ---------- Go ---------- */

  root.classList.add("ab-js");
  ctx.add(() => {
    intro();
    portrait();
    work();
  });

  // trigger points are measured once fonts are in, so the pinned length and offsets are final
  (document.fonts?.ready ?? Promise.resolve()).then(() => {
    if (!destroyed) ScrollTrigger.refresh();
  });
  listen(window, "load", () => ScrollTrigger.refresh());

  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      for (const fn of cleanups.reverse()) fn();
      root.classList.remove("ab-js");
    },
  };
};
