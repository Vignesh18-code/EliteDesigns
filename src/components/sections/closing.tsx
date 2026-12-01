"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { withBasePath } from "@/lib/base-path";

const sharp = [0.85, 0, 0.15, 1] as const;

const pageLinks = [
  { label: "Works", href: "#work" },
  { label: "Services", href: "#why-choose-us" },
  { label: "About", href: "#hero" },
  { label: "Testimonials", href: "#hero" },
];

const socialLinks = ["instagram", "linkedin", "dribbble", "behance"];

function useNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 999px)");
    const apply = () => setNarrow(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);
  return narrow;
}

function TalkButton({ filled }: { filled: boolean }) {
  const [hover, setHover] = useState(false);
  const active = filled || hover;
  const slide = "transform 0.25s cubic-bezier(0.85, 0, 0.15, 1)";
  return (
    <a
      href="#footer"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className="relative inline-block overflow-hidden rounded-full bg-[#ebedec] text-[#212121] no-underline"
      style={{
        fontFamily: "Nohemi, Inter, sans-serif",
        fontWeight: 400,
        lineHeight: "normal",
        padding:
          "clamp(1.25rem, 1.195rem + 0.28vw, 1.625rem) clamp(3.375rem, 3.265rem + 0.55vw, 4.125rem)",
      }}
    >
      <span
        className="relative z-[2] block text-[clamp(1rem,0.982rem+0.09vw,1.125rem)] uppercase"
        style={{
          paddingTop: "clamp(0.125rem, 0.107rem + 0.09vw, 0.25rem)",
          transform: active ? "translateY(-50px)" : "translateY(0)",
          transition: slide,
        }}
      >
        Let&apos;s talk
      </span>
      <span
        className="absolute inset-0 z-[2] flex items-center justify-center text-[clamp(1rem,0.982rem+0.09vw,1.125rem)] text-neutral-950 uppercase"
        style={{
          transform: active ? "translateY(0)" : "translateY(50px)",
          transition: slide,
        }}
      >
        Let&apos;s talk
      </span>
      <span
        className="absolute inset-x-0 bottom-0 z-[1] h-full origin-center rounded-full bg-gradient-to-b from-[#a5db55] to-[#6fa82f]"
        style={{
          transform: active ? "translateY(0) scaleX(1)" : "translateY(100%) scaleX(0.5)",
          transition: slide,
        }}
      />
    </a>
  );
}

function Clock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);
  const hours = now ? String(now.getHours()).padStart(2, "0") : "";
  const minutes = now ? String(now.getMinutes()).padStart(2, "0") : "";
  return (
    <p className="m-0">
      Elite Designs
      {now ? (
        <>
          {" "}
          - {hours}
          <span className="closing-colon">:</span>
          {minutes}
        </>
      ) : null}
    </p>
  );
}

const popImages = Array.from({ length: 9 }, (_, index) => withBasePath(`/footer-explosion/ProjectImage${index + 1}.webp`));

function FooterPop() {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const footer = layer?.closest("footer");
    if (!footer || !layer) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const photos = [...layer.querySelectorAll<HTMLImageElement>("img")];
    popImages.forEach((src) => {
      const preload = new Image();
      preload.src = src;
    });

    type Particle = {
      element: HTMLImageElement;
      x: number;
      y: number;
      vx: number;
      vy: number;
      rotation: number;
      rotationSpeed: number;
    };

    let particles: Particle[] = [];
    let frame = 0;
    let running = false;
    let stopped = false;
    let unlocked = true;

    const burst = () => {
      if (running || stopped || !unlocked) return;
      running = true;
      unlocked = false;
      const width = layer.offsetWidth;
      const height = layer.offsetHeight;
      particles = photos.map((element) => {
        element.style.opacity = "1";
        element.style.transform = "translate(-50%, -50%)";
        return {
          element,
          x: (Math.random() - 0.5) * width * 0.6,
          y: height * 0.5,
          vx: (Math.random() - 0.5) * 25,
          vy: -20 - 18 * Math.random(),
          rotation: 0,
          rotationSpeed: (Math.random() - 0.5) * 12,
        };
      });

      const step = () => {
        if (stopped) return;
        particles.forEach((particle) => {
          particle.vy += 0.3;
          particle.vx *= 0.98;
          particle.vy *= 0.98;
          particle.rotationSpeed *= 0.98;
          particle.x += particle.vx;
          particle.y += particle.vy;
          particle.rotation += particle.rotationSpeed;
          particle.element.style.transform = `translate(${particle.x}px, ${particle.y}px) rotate(${particle.rotation}deg)`;
        });
        if (particles.every((particle) => particle.y > height / 2)) {
          particles.forEach((particle) => {
            particle.element.style.opacity = "0";
          });
          window.setTimeout(() => {
            running = false;
            unlocked = true;
          }, 500);
          return;
        }
        frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) burst();
      },
      { threshold: 0.6 },
    );
    observer.observe(footer);
    const onResize = () => {
      unlocked = true;
      running = false;
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      stopped = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={layerRef} className="pointer-events-none absolute inset-0 z-50 h-full w-full" aria-hidden>
      {popImages.map((src) => (
        <img key={src} src={src} alt="" className="footer-pop" />
      ))}
    </div>
  );
}

function FooterLink({ href, children, offset = false }: { href: string; children: string; offset?: boolean }) {
  return (
    <a href={href} className="closing-link">
      <span className={offset ? "is-offset" : undefined}>{children}</span>
    </a>
  );
}

function GiantWord() {
  return (
    <svg
      viewBox="48 18 1294 320"
      preserveAspectRatio="none"
      role="img"
      aria-label="Elitedesigns"
      className="block w-full select-none"
      style={{ aspectRatio: "1389 / 304", height: "auto" }}
    >
      <text
        x="694.5"
        y="268"
        textAnchor="middle"
        fill="#fdfdfd"
        fontFamily="Thunder LC, Impact, sans-serif"
        fontWeight={900}
        fontSize="340"
      >
        ELITEDESIGNS
      </text>
    </svg>
  );
}

export default function Closing() {
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLParagraphElement>(null);
  const buttonRef = useRef<HTMLDivElement>(null);
  const footerInnerRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const narrow = useNarrow();
  const shown = useInView(sectionRef, { once: true, margin: "-100px", amount: 0 });
  const play = Boolean(reduced) || shown;

  useEffect(() => {
    if (reduced) return;
    let frame = 0;
    let current = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      const root = sectionRef.current;
      const title = titleRef.current;
      const copy = copyRef.current;
      const button = buttonRef.current;
      if (root && title && copy && button) {
        if (window.innerWidth < 1000) {
          current = 0;
          title.style.transform = "";
          copy.style.transform = "";
          button.style.transform = "";
        } else {
          const rect = root.getBoundingClientRect();
          const view = window.innerHeight;
          const target = Math.min(1, Math.max(0, (view - rect.top) / (rect.height + view)));
          current += (target - current) * (1 - Math.exp(-dt / 500));
          title.style.transform = `translateY(${-0.14 * current * 220}px)`;
          copy.style.transform = `translateY(${0.18 * current * 220}px)`;
          button.style.transform = `translateY(${0.14 * current * 220}px)`;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reduced]);

  useEffect(() => {
    const inner = footerInnerRef.current;
    const overlay = overlayRef.current;
    if (!inner || !overlay) return;
    const update = () => {
      const rect = inner.getBoundingClientRect();
      const range = (window.innerHeight + inner.offsetHeight) * 0.6;
      const progress = Math.min(Math.max((window.innerHeight - rect.top) / range, 0), 1);
      overlay.style.opacity = String(1 - progress);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <>
      <style>{`
        @font-face {
          font-family: "Thunder LC";
          src: url("${withBasePath("/fonts/Thunder-SemiBoldLC.woff2")}") format("woff2");
          font-weight: 600;
          font-style: normal;
          font-display: swap;
        }
        @font-face {
          font-family: "Thunder LC";
          src: url("${withBasePath("/fonts/Thunder-BlackLC.woff2")}") format("woff2");
          font-weight: 900;
          font-style: normal;
          font-display: swap;
        }
        @font-face {
          font-family: Nohemi;
          src: url("${withBasePath("/fonts/Nohemi-Light.woff2")}") format("woff2");
          font-weight: 300;
          font-style: normal;
          font-display: swap;
        }
        @font-face {
          font-family: Nohemi;
          src: url("${withBasePath("/fonts/Nohemi-Regular.woff2")}") format("woff2");
          font-weight: 400;
          font-style: normal;
          font-display: swap;
        }
        .closing-link {
          color: #fdfdfd;
          text-decoration: none;
          display: inline-block;
          font-family: Nohemi, Inter, sans-serif;
          font-weight: 300;
        }
        .closing-link span {
          display: inline-block;
          background-image: linear-gradient(transparent 0% 92%, #fdfdfd 92% 100%);
          background-repeat: no-repeat;
          background-position-x: center;
          background-size: 100% 100%;
          transition: background-size 0.25s;
          line-height: normal;
        }
        .closing-link span.is-offset { padding-bottom: 1.8px; }
        @media (min-width: 1000px) {
          .closing-link:hover span { background-size: 0% 100%; }
        }
        .plus-mark {
          position: absolute;
          top: -20px;
          width: clamp(0.5rem, 0.482rem + 0.09vw, 0.625rem);
          height: clamp(0.5rem, 0.482rem + 0.09vw, 0.625rem);
        }
        .plus-mark-left { left: -20px; }
        .plus-mark-right { right: -20px; }
        @media (max-width: 900px) {
          .plus-mark { top: -18px; }
          .plus-mark-left { left: -18px; }
          .plus-mark-right { right: -18px; }
        }
        @media (max-width: 700px) {
          .plus-mark { top: -16px; }
          .plus-mark-left { left: -16px; }
          .plus-mark-right { right: -16px; }
        }
        @media (max-width: 500px) {
          .plus-mark { top: -14px; }
          .plus-mark-left { left: -14px; }
          .plus-mark-right { right: -14px; }
        }
        .footer-slot {
          --footer-h: clamp(23.938rem, 14.581rem + 24.91vw, 53.5rem);
          height: var(--footer-h);
          clip-path: polygon(0% 0, 100% 0%, 100% 100%, 0 100%);
          z-index: 202;
          position: relative;
          background: #212121;
        }
        @media (max-width: 600px) {
          .footer-slot { --footer-h: clamp(40rem, 34.714rem + 26.43vw, 44.625rem); }
        }
        .footer-inner {
          height: calc(100vh + var(--footer-h));
          position: relative;
          top: -100vh;
        }
        .footer-sticky {
          height: var(--footer-h);
          top: calc(100vh - var(--footer-h));
          isolation: isolate;
          position: sticky;
          background: #212121;
          color: #fdfdfd;
        }
        .footer-bg {
          background: #212121;
          width: 100%;
          height: 100%;
          box-sizing: border-box;
          padding-top: clamp(5.75rem, 5.677rem + 0.37vw, 6.25rem);
          padding-bottom: clamp(0.5rem, 0.427rem + 0.37vw, 1rem);
        }
        .footer-overlay {
          pointer-events: none;
          z-index: 100;
          opacity: 1;
          background: #212121;
          position: absolute;
          inset: 0;
        }
        .footer-line {
          transform-origin: 50%;
          will-change: transform;
          z-index: 1;
          background: #fdfdfd;
          width: 100%;
          height: 2px;
          margin-block: clamp(1.375rem, 1.21rem + 0.83vw, 2.5rem);
        }
        .footer-pop {
          position: absolute;
          top: 50%;
          left: 50%;
          width: clamp(6.375rem, 4.852rem + 7.61vw, 16.75rem);
          object-fit: cover;
          opacity: 0;
          transform: translate(-50%, -50%);
          will-change: transform;
          pointer-events: none;
        }
        .closing-colon { animation: closing-colon 1s cubic-bezier(0.45, 0, 0.55, 1) infinite; }
        @keyframes closing-colon {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .closing-colon { animation: none; }
        }
      `}</style>

      {/* Transparent so the site-wide theme layer (dark base + grid) shows through. */}
      <section ref={sectionRef} className="relative isolate bg-transparent text-center text-[#fdfdfd]">
        <div
          className="relative z-[1] mx-auto"
          style={{
            paddingInline: "clamp(0.75rem, 0.64rem + 0.55vw, 1.5rem)",
            paddingTop: "clamp(10rem, 8.532rem + 7.34vw, 20rem)",
            paddingBottom: "clamp(10rem, 8.532rem + 7.34vw, 20rem)",
          }}
        >
          <div ref={titleRef} className="relative inline-block will-change-transform">
            <motion.img
              src={withBasePath("/icons/plus-light.svg")}
              alt=""
              className="plus-mark plus-mark-left"
              initial={reduced ? false : { opacity: 0, x: -20, rotate: -45 }}
              animate={play ? { opacity: 1, x: 0, rotate: 0 } : { opacity: 0, x: -20, rotate: -45 }}
              transition={{ duration: 0.6, ease: [...sharp], delay: 0.1 }}
            />
            <motion.img
              src={withBasePath("/icons/plus-light.svg")}
              alt=""
              className="plus-mark plus-mark-right"
              initial={reduced ? false : { opacity: 0, x: 20, rotate: -45 }}
              animate={play ? { opacity: 1, x: 0, rotate: 0 } : { opacity: 0, x: 20, rotate: -45 }}
              transition={{ duration: 0.6, ease: [...sharp], delay: 0.1 }}
            />
            <p
              className="m-0 uppercase"
              style={{
                fontFamily: '"Thunder LC", Impact, sans-serif',
                fontWeight: 600,
                fontSize: "clamp(2.125rem, 1.593rem + 2.66vw, 5.75rem)",
                lineHeight: "normal",
              }}
            >
              Ready to build something
              <br />
              that actually works?
            </p>
          </div>
          <p
            ref={copyRef}
            className="mx-auto will-change-transform"
            style={{
              fontFamily: "Nohemi, Inter, sans-serif",
              fontWeight: 300,
              color: "#a3a3a3",
              marginTop: "clamp(1.125rem, 1.033rem + 0.46vw, 1.75rem)",
              marginBottom: "clamp(2.375rem, 2.173rem + 1.01vw, 3.75rem)",
              fontSize: "clamp(0.875rem, 0.792rem + 0.41vw, 1.438rem)",
              lineHeight: "clamp(1.063rem, 0.98rem + 0.41vw, 1.625rem)",
            }}
          >
            Clear design, solid engineering, and focused
            <br />
            strategy — working together as one system.
          </p>
          <div ref={buttonRef} className="will-change-transform">
            <TalkButton filled={narrow} />
          </div>
        </div>
      </section>

      <footer id="footer" className="footer-slot">
        <div className="footer-inner" ref={footerInnerRef}>
          <div className="footer-sticky">
            <div className="footer-bg">
              <div
                className="relative mx-auto"
                style={{
                  paddingInline: "clamp(0.75rem, 0.64rem + 0.55vw, 1.5rem)",
                  fontFamily: "Nohemi, Inter, sans-serif",
                  fontWeight: 300,
                  lineHeight: "normal",
                }}
              >
                <div className="relative flex flex-col gap-[42px] text-[clamp(0.875rem,0.857rem+0.09vw,1rem)] min-[600px]:flex-row min-[600px]:items-start min-[600px]:justify-between min-[600px]:gap-[14px]">
                  <img
                    src={withBasePath("/logo-elite-designs-white.png")}
                    alt=""
                    className="pointer-events-none absolute top-1/2 left-1/2 hidden h-[clamp(7.25rem,0.964rem+31.43vw,12.75rem)] w-[clamp(7.25rem,0.964rem+31.43vw,12.75rem)] -translate-x-1/2 -translate-y-1/2 opacity-[0.11] max-[599px]:block"
                  />
                  <div className="flex flex-col items-start gap-[14px] max-[599px]:gap-4">
                    <FooterLink href="#footer" offset>Book a call</FooterLink>
                    <Clock />
                  </div>
                  <div className="flex flex-col items-start gap-[14px] max-[599px]:gap-4">
                    {pageLinks.map((link) => (
                      <FooterLink key={link.label} href={link.href} offset={link.label === "About"}>
                        {link.label}
                      </FooterLink>
                    ))}
                  </div>
                  <div className="flex flex-col items-end gap-[14px] max-[599px]:gap-4">
                    {socialLinks.map((label) => (
                      <FooterLink key={label} href="#" offset={label === "instagram"}>
                        {label}
                      </FooterLink>
                    ))}
                  </div>
                  <div className="flex flex-col items-end gap-[14px] text-right max-[599px]:gap-4">
                    <FooterLink href="#footer" offset>Privacy Policy</FooterLink>
                    <p className="m-0">©2026 All Rights Reserved</p>
                  </div>
                </div>
                <motion.div
                  className="footer-line"
                  initial={reduced ? false : { scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true, amount: 0 }}
                  transition={{ duration: 1.88, ease: [...sharp] }}
                />
                <GiantWord />
              </div>
            </div>
            <FooterPop />
            <div className="footer-overlay" ref={overlayRef} />
          </div>
        </div>
      </footer>
    </>
  );
}
