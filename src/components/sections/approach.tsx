"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { motion, useInView, type Transition, type Variants } from "motion/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { withBasePath } from "@/lib/base-path";
import s from "./approach.module.css";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

// Easing curves used throughout the reference build.
const defaultEase = [0.85, 0, 0.15, 1] as const;
const maskTextEase = [0.33, 1, 0.68, 1] as const;

const steps = [
  {
    title: "Performance First",
    body: "I focus on building websites that load fast and feel smooth from the first interaction. Performance is considered at every stage, from structure and assets to code quality and optimization, ensuring reliable results on real devices and networks.",
    link: "Learn more",
    href: "#why-choose-us",
    green: false,
    underlineOffset: false,
  },
  {
    title: "Clean & Scalable Code",
    body: "I write clean, well-structured, and maintainable code with a strong focus on clarity and long-term scalability. This approach makes projects easier to understand, update, and extend over time, while reducing complexity and keeping the codebase reliable as it grows.",
    link: "My workflow",
    href: "#work",
    green: true,
    underlineOffset: true,
  },
  {
    title: "Modern UI & UX",
    body: "I design and build interfaces with clarity, usability, and consistency in mind. Layouts, interactions, and responsive behavior are carefully crafted to provide an intuitive experience that works seamlessly across all devices and screen sizes.",
    link: "View approach",
    href: "#work",
    green: false,
    underlineOffset: true,
  },
  {
    title: "SEO & Best Practices",
    body: "Websites are built using modern best practices and strong technical SEO foundations from the very beginning of the project. This includes clean structure, accessibility, semantic markup, and optimization techniques that support visibility, performance, and long-term growth.",
    link: "See details",
    href: "#why-choose-us",
    green: true,
    underlineOffset: false,
  },
  {
    title: "Reliable Delivery",
    body: "From the initial idea to the final launch, I focus on clear communication, thoughtful planning, and reliable delivery at every stage of the process. Each project is carefully tested and refined to ensure stability, quality, and confidence when the product goes live.",
    link: "How I work",
    href: "#approach",
    green: false,
    underlineOffset: false,
  },
];

function useIsMobile(breakpoint = 1000) {
  const query = `(max-width: ${breakpoint}px)`;
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/* Element drifts toward the cursor and springs back (elastic) on leave. */
function Magnet({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const mobile = useIsMobile();

  useEffect(() => {
    const element = ref.current;
    if (!element || mobile) return;
    const toX = gsap.quickTo(element, "x", { duration: 1, ease: "elastic.out(1, 0.3)" });
    const toY = gsap.quickTo(element, "y", { duration: 1, ease: "elastic.out(1, 0.3)" });
    const move = (event: MouseEvent) => {
      const { height, width, left, top } = element.getBoundingClientRect();
      toX(event.clientX - (left + width / 2));
      toY(event.clientY - (top + height / 2));
    };
    const leave = () => {
      toX(0);
      toY(0);
    };
    element.addEventListener("mousemove", move);
    element.addEventListener("mouseleave", leave);
    return () => {
      element.removeEventListener("mousemove", move);
      element.removeEventListener("mouseleave", leave);
      gsap.set(element, { x: 0, y: 0 });
    };
  }, [mobile]);

  return <div ref={ref}>{children}</div>;
}

function ArrowLink({
  href,
  text,
  variant,
  underlineOffset,
  className,
}: {
  href: string;
  text: string;
  variant: "gray" | "black";
  underlineOffset: boolean;
  className: string;
}) {
  const mobile = useIsMobile(1000);
  const icon = withBasePath(variant === "black" ? "/icons/arrow-black.svg" : "/icons/arrow-gray.svg");
  const textClass = underlineOffset ? `${s.text} ${s.textBottom}` : s.text;
  const iconTransition: Transition = { duration: 0.25, ease: "easeInOut" };

  const link = (
    <motion.div
      initial="initial"
      whileHover={mobile ? undefined : "hover"}
      className={`${s.arrowLink} ${s[variant]} ${className}`}
    >
      <a href={href} className={s.linkContent}>
        <div className={s.linkLineMask}>
          <span className={textClass} style={{ display: "inline-block", transform: "none" }}>
            {text}
          </span>
        </div>
        <div className={s.iconWrapper} style={{ transform: "none" }}>
          {mobile ? (
            <div className={s.iconContainer}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={icon} alt="Arrow Right Icon" width={16} height={16} className={s.icon} />
            </div>
          ) : (
            <>
              <motion.div
                variants={{
                  initial: { x: 0, y: 0, scale: 1 },
                  hover: { x: 7, y: -7, scale: 0 },
                }}
                transition={iconTransition}
                className={s.iconContainer}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={icon} alt="Arrow Right Icon" width={16} height={16} className={s.icon} />
              </motion.div>
              <motion.div
                variants={{
                  initial: { x: -7, y: 7, scale: 0 },
                  hover: { x: 0, y: 0, scale: 1 },
                }}
                transition={iconTransition}
                className={s.iconContainer}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={icon} alt="Arrow Right Icon" width={16} height={16} className={s.icon} />
              </motion.div>
            </>
          )}
        </div>
      </a>
    </motion.div>
  );

  return mobile ? link : <Magnet>{link}</Magnet>;
}

/* Window-scroll card stack driven by its own Lenis instance, exactly like
   the reference: cards pin at 30% of the viewport, scale toward
   0.85 + index * 0.03, and the ones underneath blur 3px per layer. */
function ScrollStack({ children }: { children: ReactNode }) {
  const itemDistance = 50;
  const itemScale = 0.03;
  const itemStackDistance = 10;
  const stackPosition = 0.3;
  const scaleEndPosition = 0.1;
  const baseScale = 0.85;
  const blurAmount = 3;

  const scrollerRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<HTMLElement[]>([]);
  const lastRef = useRef(new Map<number, { translateY: number; scale: number; rotation: number; blur: number }>());
  const updatingRef = useRef(false);
  const loopRef = useRef<number | null>(null);
  const frameRef = useRef<number | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const documentTop = (element: HTMLElement) => element.getBoundingClientRect().top + window.scrollY;
  const progressBetween = (value: number, start: number, end: number) =>
    value < start ? 0 : value > end ? 1 : (value - start) / (end - start);

  const update = useCallback(() => {
    const cards = cardsRef.current;
    if (!cards.length || updatingRef.current) return;
    updatingRef.current = true;
    const scrollTop = window.scrollY;
    const containerHeight = window.innerHeight;
    const stack = stackPosition * containerHeight;
    const scaleEnd = scaleEndPosition * containerHeight;
    const end = endRef.current;
    const endTop = end ? documentTop(end) : 0;

    cards.forEach((card, index) => {
      if (!card) return;
      const cardTop = documentTop(card);
      const triggerStart = cardTop - stack - itemStackDistance * index;
      const pinStart = cardTop - stack - itemStackDistance * index;
      const pinEnd = endTop - containerHeight / 2;
      const scaleProgress = progressBetween(scrollTop, triggerStart, cardTop - scaleEnd);
      const targetScale = baseScale + index * itemScale;

      let blur = 0;
      let topIndex = 0;
      for (let j = 0; j < cards.length; j++) {
        if (scrollTop >= documentTop(cards[j]) - stack - itemStackDistance * j) topIndex = j;
      }
      if (index < topIndex) blur = Math.max(0, (topIndex - index) * blurAmount);

      let translateY = 0;
      if (scrollTop >= pinStart && scrollTop <= pinEnd) {
        translateY = scrollTop - cardTop + stack + itemStackDistance * index;
      } else if (scrollTop > pinEnd) {
        translateY = pinEnd - cardTop + stack + itemStackDistance * index;
      }

      const next = {
        translateY: Math.round(100 * translateY) / 100,
        scale: Math.round(1000 * (1 - scaleProgress * (1 - targetScale))) / 1000,
        rotation: 0,
        blur: Math.round(100 * blur) / 100,
      };
      const previous = lastRef.current.get(index);
      if (
        !previous ||
        Math.abs(previous.translateY - next.translateY) > 0.5 ||
        Math.abs(previous.scale - next.scale) > 0.002 ||
        Math.abs(previous.rotation - next.rotation) > 0.1 ||
        Math.abs(previous.blur - next.blur) > 0.1
      ) {
        card.style.transform = `translate3d(0, ${next.translateY}px, 0) scale(${next.scale}) rotate(${next.rotation}deg)`;
        card.style.filter = next.blur > 0 ? `blur(${next.blur}px)` : "";
        lastRef.current.set(index, next);
      }
    });
    updatingRef.current = false;
  }, []);

  const scheduleUpdate = useCallback(() => {
    if (frameRef.current) cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(() => update());
  }, [update]);

  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const cards = Array.from(scroller.querySelectorAll<HTMLElement>(`.${s.stackCard}`));
    cardsRef.current = cards;
    const last = lastRef.current;
    cards.forEach((card, index) => {
      if (index < cards.length - 1) card.style.marginBottom = `${itemDistance}px`;
      card.style.willChange = "transform, filter";
      card.style.transformOrigin = "top center";
      card.style.backfaceVisibility = "hidden";
      card.style.transform = "translateZ(0)";
      card.style.perspective = "1000px";
      card.style.transition = "transform 0.1s ease-out, filter 0.1s ease-out";
    });

    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 2,
      infinite: false,
      wheelMultiplier: 1,
      lerp: 0.075,
      syncTouch: true,
      syncTouchLerp: 0.075,
    });
    lenis.on("scroll", scheduleUpdate);
    const raf = (time: number) => {
      lenis.raf(time);
      loopRef.current = requestAnimationFrame(raf);
    };
    loopRef.current = requestAnimationFrame(raf);
    lenisRef.current = lenis;
    update();

    return () => {
      if (loopRef.current) cancelAnimationFrame(loopRef.current);
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
      lenisRef.current?.destroy();
      cardsRef.current = [];
      last.clear();
      updatingRef.current = false;
    };
  }, [scheduleUpdate, update]);

  return (
    <div className={s.scroller} ref={scrollerRef}>
      <div className={s.inner}>
        {children}
        <div className={s.end} ref={endRef} />
      </div>
    </div>
  );
}

const maskLine: Variants = {
  initial: { y: "108%" },
  animate: (index: number) => ({
    y: "0",
    transition: { duration: 0.75, ease: defaultEase, delay: 0.2 + 0.075 * index },
  }),
};

const maskKicker: Variants = {
  initial: { y: "108%" },
  animate: (index: number) => ({
    y: "0",
    transition: { duration: 0.75, ease: maskTextEase, delay: 0.2 + 0.075 * index },
  }),
};

export default function Approach() {
  const headRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const mobile = useIsMobile(1000);
  const shown = useInView(headRef, { once: true, margin: "-80px" });

  // Title drifts up 105.6px across the section's full pass (desktop).
  useEffect(() => {
    const container = containerRef.current;
    const title = titleRef.current;
    if (!container || !title) return;
    const reset = () => gsap.set(title, { y: 0 });
    if (mobile) {
      reset();
      return;
    }
    const trigger = ScrollTrigger.create({
      trigger: container,
      start: "top bottom",
      end: "bottom top",
      scrub: 0.5,
      onUpdate: (self) => {
        gsap.set(title, { y: -0.48 * self.progress * 220 });
      },
      onLeaveBack: reset,
    });
    // Sections above this one load media lazily; keep the trigger's
    // start/end in sync with the real document layout.
    let pending = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(() => ScrollTrigger.refresh());
    });
    observer.observe(document.body);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(pending);
      trigger.kill();
      reset();
    };
  }, [mobile]);

  return (
    <div id="approach" className={s.section}>
      <style>{`
        @font-face {
          font-family: Nohemi;
          src: url("${withBasePath("/fonts/Nohemi-ExtraLight.woff2")}") format("woff2");
          font-weight: 200;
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
        @font-face {
          font-family: Thunder-LC;
          src: url("${withBasePath("/fonts/Thunder-SemiBoldLC.woff2")}") format("woff2");
          font-weight: 600;
          font-style: normal;
          font-display: swap;
        }
        @font-face {
          font-family: Thunder-LC;
          src: url("${withBasePath("/fonts/Thunder-ExtraBoldLC.woff2")}") format("woff2");
          font-weight: 800;
          font-style: normal;
          font-display: swap;
        }
      `}</style>
      <div ref={containerRef} className={s.container}>
        <div className={s.content}>
          <div className={s.head} ref={headRef}>
            <div ref={titleRef} className={s.titleWrapper}>
              <div className={s.lineMask}>
                <motion.p
                  custom={0}
                  variants={maskKicker}
                  initial="initial"
                  animate={shown ? "animate" : "initial"}
                  className={s.title}
                >
                  Strategy
                </motion.p>
              </div>
              <div className={s.subTitle}>
                <div className={s.lineMask}>
                  <motion.span
                    custom={1}
                    variants={maskLine}
                    initial="initial"
                    animate={shown ? "animate" : "initial"}
                  >
                    How I Approach
                  </motion.span>
                </div>{" "}
                <div className={s.lineMask}>
                  <motion.span
                    custom={2}
                    variants={maskLine}
                    initial="initial"
                    animate={shown ? "animate" : "initial"}
                    className={s.bottomSpan}
                  >
                    Every Project?
                  </motion.span>
                </div>
              </div>
            </div>
          </div>

          <ScrollStack>
            {steps.map((step, index) => (
              <div key={step.title} className={s.stackCard}>
                <div className={step.green ? `${s.card} ${s.cardGreen}` : s.card}>
                  <p className={s.cardTitle}>{step.title}</p>
                  <p className={s.cardDescription}>{step.body}</p>
                  <div className={s.cardLinkWrapper}>
                    <ArrowLink
                      className={s.cardLink}
                      variant={step.green ? "black" : "gray"}
                      href={step.href}
                      text={step.link}
                      underlineOffset={step.underlineOffset}
                    />
                  </div>
                  <span className={s.cardNumber}>{String(index + 1).padStart(2, "0")}</span>
                </div>
              </div>
            ))}
          </ScrollStack>
        </div>
      </div>
    </div>
  );
}
