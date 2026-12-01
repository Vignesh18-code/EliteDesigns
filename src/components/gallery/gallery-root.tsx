"use client";

import "@/lib/gallery/styles.css";

import { useEffect, useRef } from "react";
import { Archivo, DM_Sans } from "next/font/google";
import { cn } from "@/lib/utils";
import type { GalleryApp } from "@/lib/gallery";

// PP Telegraf is the design's typeface (see styles.css); Archivo stands in until it loads.
const fallback = Archivo({ subsets: ["latin"], weight: ["300", "400", "700"], variable: "--gp-font-fallback", display: "swap" });
// The selection cards are set in a geometric sans at medium weight.
const card = DM_Sans({ subsets: ["latin"], weight: "500", variable: "--gp-font-card", display: "swap" });

type Props = {
  /**
   * Give the page its own smooth scroll. Leave off inside pages that already run one
   * (the 3D service pages): the animations follow whichever scroll is active.
   */
  smooth?: boolean;
  className?: string;
  children: React.ReactNode;
};

/**
 * Wraps Gallery sections and brings them to life on the client (scroll animations,
 * the 3D project ring, sliders, cursor trail). The markup is server-rendered; the
 * engine is loaded on the client only and fully undone on unmount.
 */
export default function GalleryRoot({ smooth = false, className, children }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let cancelled = false;
    let app: GalleryApp | null = null;

    import("@/lib/gallery").then(({ mountGallery }) => {
      if (cancelled) return;
      app = mountGallery(root, { smooth });
    });

    return () => {
      cancelled = true;
      app?.destroy();
    };
  }, [smooth]);

  return (
    <div ref={rootRef} className={cn("gp", fallback.variable, card.variable, className)}>
      {children}
    </div>
  );
}
