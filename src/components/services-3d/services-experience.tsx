"use client";

import "@fontsource/anton/400.css";
import "@fontsource/host-grotesk/300.css";
import "@fontsource/host-grotesk/400.css";
import "@fontsource/host-grotesk/500.css";
import "@fontsource/host-grotesk/600.css";
import "@/lib/services-3d/styles.css";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CONCEPTS, getConceptBySlug, servicePath, type ConceptId } from "@/lib/services-3d/config";
import type { ServicesApp } from "@/lib/services-3d";
import GalleryRoot from "@/components/gallery/gallery-root";
import { SelectionSection, StatementSection } from "@/components/gallery/sections";

const conceptFromPath = (path: string | null) => getConceptBySlug(path?.split("/")[2]) ?? CONCEPTS[0];

/**
 * The 3D services hero (Photo Shoots / Video & Design / Digital Tech).
 * Lives in the /services layout so switching services keeps the scene alive and animates
 * between them; the URL is the source of truth for which service is shown.
 */
export default function ServicesExperience() {
  const rootRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<ServicesApp | null>(null);
  const router = useRouter();
  const routerRef = useRef(router);
  const concept = conceptFromPath(usePathname());
  const conceptRef = useRef<ConceptId>(concept.id);

  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let cancelled = false;
    let app: ServicesApp | null = null;

    // Loaded on the client only: the engine touches window, WebGL and audio.
    import("@/lib/services-3d").then(({ mountServices }) => {
      if (cancelled) return;
      app = mountServices(root, {
        initial: conceptRef.current,
        navigate: (id) => {
          const target = CONCEPTS.find((c) => c.id === id);
          if (target) routerRef.current.push(servicePath(target), { scroll: false });
        },
      });
      appRef.current = app;
    });

    return () => {
      cancelled = true;
      app?.destroy();
      appRef.current = null;
    };
  }, []);

  useEffect(() => {
    conceptRef.current = concept.id;
    appRef.current?.select(concept.id);
  }, [concept.id]);

  return (
    <div ref={rootRef} className="ed3d">
      {/* The WebGL canvas is created by the engine, just before this shade. */}
      <div className="webgl-shade" data-shade aria-hidden="true" />

      <section className="hero" data-hero aria-label="Our services">
        <div className="hero__copy">
          <h1 className="hero__title" data-title aria-live="polite" />
          <svg className="hero__scribble" data-scribble viewBox="0 0 640 220" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="ed3d-scribble-fade" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="currentColor" stopOpacity="1" />
                <stop offset="0.62" stopColor="currentColor" stopOpacity="0.95" />
                <stop offset="1" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
              <filter id="ed3d-scribble-rough" x="-5%" y="-20%" width="110%" height="140%">
                <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={4} />
                <feDisplacementMap in="SourceGraphic" scale={3.2} />
              </filter>
            </defs>
            <path
              data-scribble-path
              d="M14 206 C 96 170, 180 134, 268 104 C 300 93, 326 84, 344 78 L 296 112 C 380 84, 480 52, 630 22"
              stroke="url(#ed3d-scribble-fade)"
              strokeWidth={7}
              strokeLinecap="round"
              strokeLinejoin="round"
              filter="url(#ed3d-scribble-rough)"
            />
          </svg>
          <nav className="pager" data-pager aria-label="Our services">
            <p className="pager__head">
              ( Our Services <span data-index>01</span>/03 )
            </p>
          </nav>
        </div>


        <button className="scroll-btn" type="button" data-scroll-down aria-label="Scroll to content">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M7 10l5 5 5-5" />
          </svg>
        </button>
      </section>

      {/* Selection cards and the photo statement sit right under the 3D hero.
          They follow this page's own smooth scroll, so they don't start a second one. */}
      <GalleryRoot>
        <SelectionSection />
        <StatementSection contactHref="/works#contact" />
      </GalleryRoot>

      <section className="statement" data-statement-section>
        <p className="statement__text" data-statement />
        <div className="statement__meta">
          <p className="label" data-label />
          <p className="statement__summary" data-summary />
        </div>
      </section>

      <section className="services" aria-labelledby="ed3d-services-title">
        <div className="services__head">
          <p className="label" id="ed3d-services-title">
            ( What we do )
          </p>
          <a className="pill" href="mailto:hello@elitedesigns.studio">
            <span>Start a project</span>
            <span className="pill__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M7 17L17 7M9 7h8v8" />
              </svg>
            </span>
          </a>
        </div>
        <ol className="services__list" data-services />
      </section>

      <section className="next" aria-label="Next service">
        <p className="label">( Next service )</p>
        <button className="next__title" type="button" data-next>
          <span data-next-title />
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
      </section>

      <footer className="footer">
        <span className="logo">
          ELITE<span className="logo__dot" />
          DESIGNS
        </span>
        <nav className="footer__links" aria-label="Social">
          <a href="#" rel="noopener">
            Instagram
          </a>
          <a href="#" rel="noopener">
            Behance
          </a>
          <a href="#" rel="noopener">
            LinkedIn
          </a>
        </nav>
        <span className="footer__copy">
          © <span data-year /> Elite Designs
        </span>
      </footer>

    </div>
  );
}
