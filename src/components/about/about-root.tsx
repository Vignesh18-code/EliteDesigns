"use client";

import "@/lib/about/styles.css";

import { useEffect, useRef } from "react";
import { Cutive_Mono, Fragment_Mono, Stack_Sans_Headline, Stack_Sans_Text } from "next/font/google";
import type { AboutApp } from "@/lib/about";

// The two reference sections' typefaces, all from Google Fonts.
const headline = Stack_Sans_Headline({ subsets: ["latin"], weight: "200", variable: "--ab-headline", display: "swap" });
const text = Stack_Sans_Text({ subsets: ["latin"], weight: "300", variable: "--ab-text", display: "swap" });
const mono = Fragment_Mono({ subsets: ["latin"], weight: "400", variable: "--ab-mono", display: "swap" });
// The title is set bold; Cutive Mono only ships one weight, so the browser emboldens it, as on the reference.
const cutive = Cutive_Mono({ subsets: ["latin"], weight: "400", variable: "--ab-cutive", display: "swap" });

/**
 * Wraps the About page and starts its animations on the client. The markup is
 * server-rendered; the engine loads on the client only and is fully undone on unmount.
 */
export default function AboutRoot({ children }: { children: React.ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let cancelled = false;
    let app: AboutApp | null = null;
    import("@/lib/about").then(({ mountAbout }) => {
      if (!cancelled) app = mountAbout(root);
    });
    return () => {
      cancelled = true;
      app?.destroy();
    };
  }, []);

  return (
    // `ab-js` hides the intro text until the script fades it in (a CSS fallback shows it after 3.5s regardless).
    <div ref={rootRef} className={`ab ab-js ${headline.variable} ${text.variable} ${mono.variable} ${cutive.variable}`}>
      {children}
    </div>
  );
}
