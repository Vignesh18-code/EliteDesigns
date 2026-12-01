"use client";

import { useEffect, useRef, useState } from "react";
import { Fraunces } from "next/font/google";
import { useReducedMotion } from "motion/react";
import { withBasePath } from "@/lib/base-path";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: "400",
});

const services = [
  {
    title: "Brand Identity & Strategy",
    body: "We build meaningful brand identities — from strategic positioning to visual systems that bring your brand to life.",
    tags: ["Positioning", "Visual Identity", "Design System"],
  },
  {
    title: "Digital Marketing & Growth",
    body: "We craft modern brand identities built to thrive across digital platforms and experiences.",
    tags: ["Conversion Rate Optimization", "Analytics", "A/B Testing"],
  },
  {
    title: "Social Media & Content Marketing",
    body: "We create strategic content and campaigns that grow audiences and strengthen brand presence.",
    tags: ["Content Strategy", "Creative Production", "Campaign Management"],
  },
  {
    title: "UI/UX & Product Design",
    body: "We design intuitive interfaces and user journeys that enhance usability, engagement, and product experience.",
    tags: ["User Research", "Interface Design", "Product Scaling"],
  },
  {
    title: "Website Design & Development",
    body: "We build fast, scalable websites designed for performance, clarity, and seamless digital experiences.",
    tags: ["UI Development", "Performance", "SEO Setup"],
  },
];

const STEP = (34 * Math.PI) / 180;
const STEP_SCROLL = 200;

function dialGeometry(height: number) {
  const radius = Math.min(height * 0.5, 480);
  return {
    radius,
    cx: -radius * 0.2,
    cy: height / 2,
  };
}

function easeOut(t: number) {
  const p = Math.min(1, Math.max(0, t));
  return 1 - (1 - p) ** 3;
}

function TitleReveal({
  text,
  titleClass,
  play,
}: {
  text: string;
  titleClass: string;
  play: boolean;
}) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(true);

  useEffect(() => {
    if (!play || reduced) {
      setShown(true);
      return;
    }
    setShown(false);
    const frame = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(frame);
  }, [play, reduced, text]);

  const words = text.split(" ");

  return (
    <h2 className={`${titleClass} text-[34px] leading-[1.08] tracking-[-0.04em] text-white sm:text-[52px]`}>
      {words.map((word, wordIndex) => {
        const start =
          words.slice(0, wordIndex).reduce((sum, part) => sum + part.length + 1, 0);
        return (
          <span key={`${word}-${wordIndex}`} className="inline-block whitespace-nowrap">
            {[...word].map((char, charIndex) => (
              <span
                key={charIndex}
                className="inline-block"
                style={{
                  opacity: shown ? 1 : 0.3,
                  transform: shown ? "translate3d(0,0,0)" : "translate3d(-7px,0,0)",
                  transition: reduced
                    ? "none"
                    : `opacity 0.7s cubic-bezier(0.16,1,0.3,1) ${0.18 + (start + charIndex) * 0.028}s, transform 0.7s cubic-bezier(0.16,1,0.3,1) ${0.18 + (start + charIndex) * 0.028}s`,
                }}
              >
                {char}
              </span>
            ))}
            {wordIndex < words.length - 1 ? "\u00A0" : null}
          </span>
        );
      })}
    </h2>
  );
}

function ServiceCopy({
  service,
  titleClass,
  play,
}: {
  service: (typeof services)[number];
  titleClass: string;
  play: boolean;
}) {
  return (
    <>
      <TitleReveal text={service.title} titleClass={titleClass} play={play} />
      <p className="mt-5 max-w-[460px] text-[16px] leading-6 text-white/60">{service.body}</p>
      <div className="mt-6 flex flex-wrap gap-2.5">
        {service.tags.map((tag) => (
          <span
            key={tag}
            className="rounded-full border border-[#8CC63F]/35 bg-white/5 px-4 py-2 text-sm text-white/90 shadow-[inset_0_0_0_1px_rgba(165,219,85,0.08)] backdrop-blur-sm"
          >
            {tag}
          </span>
        ))}
      </div>
    </>
  );
}

export default function WhyChooseUs() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const dialRef = useRef(0);
  const textFromRef = useRef(0);
  const textToRef = useRef(0);
  const textStartRef = useRef(0);
  const reduced = useReducedMotion();
  const [dial, setDial] = useState(0);
  const [swap, setSwap] = useState({ from: 0, to: 0, mix: 1 });
  const [picked, setPicked] = useState(0);
  const [size, setSize] = useState({ w: 1440, h: 800 });

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const measure = () => {
      const box = stage.getBoundingClientRect();
      setSize({ w: box.width, h: box.height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reduced) return;
    const section = sectionRef.current;
    if (!section) return;

    let frame = 0;
    let last = performance.now();
    let pending = 0;
    let lockedUntil = 0;
    let quietUntil = 0;

    const tick = (now: number) => {
      frame = window.requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const box = section.getBoundingClientRect();
      if (box.bottom < -240 || box.top > window.innerHeight + 240) return;

      const distance = Math.max(section.offsetHeight - window.innerHeight, 1);
      const scrolled = Math.min(Math.max(-box.top, 0), distance);
      const step = distance / (services.length - 1);
      const pos = scrolled / step;
      let desired = textToRef.current;
      if (pos > desired + 0.55) desired = Math.min(services.length - 1, desired + 1);
      else if (pos < desired - 0.55) desired = Math.max(0, desired - 1);
      if (desired !== textToRef.current) {
        textFromRef.current = textToRef.current;
        textToRef.current = desired;
        textStartRef.current = now;
      }

      const mix =
        textFromRef.current === textToRef.current
          ? 1
          : easeOut(Math.min(1, (now - textStartRef.current) / 680));
      const dialTarget = textToRef.current;
      const dialNext = dialRef.current + (dialTarget - dialRef.current) * (1 - Math.exp(-dt / 0.34));
      const dialSettled = Math.abs(dialTarget - dialNext) < 0.0008 ? dialTarget : dialNext;
      const dialChanged = Math.abs(dialSettled - dialRef.current) >= 0.0004;
      dialRef.current = dialSettled;
      if (dialChanged) setDial(dialSettled);
      setSwap((current) => {
        if (
          current.from === textFromRef.current &&
          current.to === textToRef.current &&
          Math.abs(current.mix - mix) < 0.004
        ) {
          return current;
        }
        return { from: textFromRef.current, to: textToRef.current, mix };
      });
    };

    const onWheel = (event: WheelEvent) => {
      const box = section.getBoundingClientRect();
      const view = window.innerHeight;
      const engaged = box.top <= 2 && box.bottom >= view - 2;
      if (!engaged) return;
      const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
      if (delta === 0) return;
      const dir = delta > 0 ? 1 : -1;
      const index = textToRef.current;
      const atEdge =
        (index <= 0 && dir < 0) || (index >= services.length - 1 && dir > 0);
      if (atEdge) return;

      event.preventDefault();
      const now = performance.now();
      if (now < lockedUntil || now < quietUntil) {
        quietUntil = now + 240;
        pending = 0;
        return;
      }
      pending += delta;
      if (Math.abs(pending) < 28) return;
      const next = Math.min(services.length - 1, Math.max(0, index + Math.sign(pending)));
      pending = 0;
      lockedUntil = now + 700;
      quietUntil = now + 240;
      const distance = Math.max(section.offsetHeight - view, 1);
      const step = distance / (services.length - 1);
      const start = box.top + window.scrollY;
      window.scrollTo({ top: start + next * step, behavior: "auto" });
    };

    frame = window.requestAnimationFrame(tick);
    window.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("wheel", onWheel);
    };
  }, [reduced]);

  const active = reduced ? picked : dial;
  const copyFrom = reduced ? picked : swap.from;
  const copyTo = reduced ? picked : swap.to;
  const copyMix = reduced ? 1 : swap.mix;
  const leave = copyFrom === copyTo ? 1 : Math.min(1, copyMix / 0.4);
  const enter = copyFrom === copyTo ? 1 : Math.max(0, (copyMix - 0.38) / 0.62);
  const { radius, cx, cy } = dialGeometry(size.h || 800);
  const contentLeft = Math.min(cx + radius + 120, size.w * 0.36);
  const imageReserve = Math.min(380, size.w * 0.26);
  const contentWidth = Math.min(400, Math.max(200, size.w - contentLeft - imageReserve - 72));

  const goTo = (index: number) => {
    if (reduced) {
      setPicked(index);
      return;
    }
    const section = sectionRef.current;
    if (!section) return;
    const distance = section.offsetHeight - window.innerHeight;
    const top = section.getBoundingClientRect().top + window.scrollY;
    const step = distance / (services.length - 1);
    if (index !== textToRef.current) {
      textFromRef.current = textToRef.current;
      textToRef.current = index;
      textStartRef.current = performance.now();
    }
    window.scrollTo({
      top: top + index * step,
      behavior: "auto",
    });
  };

  return (
    <section
      id="why-choose-us"
      ref={sectionRef}
      className="relative text-white"
      style={{
        height: reduced ? "auto" : `calc(100vh + ${(services.length - 1) * STEP_SCROLL}px)`,
      }}
    >
      <div
        ref={stageRef}
        className={
          reduced
            ? "relative min-h-[760px] overflow-hidden"
            : "sticky top-0 h-screen overflow-hidden"
        }
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 55% 70% at 28% 50%, rgba(140,198,63,0.16), transparent 62%)",
          }}
        />

        <svg
          aria-hidden
          className="pointer-events-none absolute"
          style={{
            left: cx - radius,
            top: cy - radius,
            width: radius * 2,
            height: radius * 2,
          }}
        >
          <circle
            cx={radius}
            cy={radius}
            r={radius - 1}
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.35"
            strokeOpacity="0.92"
          />
        </svg>

        <span
          aria-hidden
          className="absolute h-3 w-3 rounded-full bg-gradient-to-b from-[#a5db55] to-[#6fa82f] shadow-[0_0_18px_rgba(140,198,63,0.85)]"
          style={{
            left: cx + radius - 40,
            top: cy - 6,
          }}
        />

        {services.map((service, index) => {
          const theta = (index - active) * STEP;
          const visible = Math.abs(theta) < 2.05;
          const fade = Math.min(1, Math.max(0, 1 - (Math.abs(theta) - 1.25) / 0.7));
          const near = Math.exp(-(theta * theta) / (STEP * STEP * 0.7));
          return (
            <button
              key={service.title}
              type="button"
              onClick={() => goTo(index)}
              aria-label={`Service ${String(index + 1).padStart(2, "0")}`}
              aria-current={near > 0.72 ? "true" : undefined}
              className={`${fraunces.className} absolute grid h-11 w-11 place-items-center rounded-full bg-white text-[18px] leading-none tracking-[-0.04em] text-neutral-950`}
              style={{
                left: cx + Math.cos(theta) * radius,
                top: cy + Math.sin(theta) * radius,
                transform: `translate(-50%, -50%) scale(${1 + near * 0.08})`,
                opacity: visible ? fade : 0,
                pointerEvents: visible && fade > 0.35 ? "auto" : "none",
              }}
            >
              {String(index + 1).padStart(2, "0")}
            </button>
          );
        })}

        <div
          className="absolute top-1/2"
          style={{
            left: contentLeft,
            width: contentWidth,
            transform: "translateY(-50%)",
          }}
        >
          <p className="mb-5 text-xs font-medium tracking-[0.22em] text-[#a5db55] uppercase">
            Services
          </p>
          <div className="relative h-[380px] overflow-hidden">
            {copyFrom !== copyTo && (
              <article
                aria-hidden
                className="absolute inset-0"
                style={{
                  opacity: 1 - leave,
                  transform: `translateY(${-leave * 100}%)`,
                }}
              >
                <ServiceCopy service={services[copyFrom]} titleClass={fraunces.className} play={false} />
              </article>
            )}
            <article
              className="absolute inset-0"
              style={{
                opacity: enter,
                transform: `translateY(${(1 - enter) * 100}%)`,
              }}
            >
              <ServiceCopy service={services[copyTo]} titleClass={fraunces.className} play />
            </article>
          </div>
        </div>

        <div className="pointer-events-none absolute top-1/2 right-[4%] hidden w-[min(380px,26vw)] -translate-y-1/2 lg:block">
          <div
            aria-hidden
            className="absolute inset-0 -z-10 blur-3xl"
            style={{
              background:
                "radial-gradient(circle at 50% 50%, rgba(140,198,63,0.28), transparent 68%)",
              opacity: 0.45 + enter * 0.55,
            }}
          />
          {copyFrom !== copyTo && (
            <img
              src={withBasePath("/Brand.png")}
              alt=""
              className="absolute inset-0 h-full w-full object-contain mix-blend-screen"
              style={{
                opacity: 1 - leave,
                transform: `translateY(${-leave * 16}%) scale(${1 - leave * 0.05})`,
              }}
            />
          )}
          <img
            src={withBasePath("/Brand.png")}
            alt="Brand"
            className="h-[min(460px,58vh)] w-full object-contain mix-blend-screen"
            style={{
              opacity: enter,
              transform: `translateY(${(1 - enter) * 16}%) scale(${0.94 + enter * 0.06})`,
            }}
          />
        </div>
      </div>
    </section>
  );
}
