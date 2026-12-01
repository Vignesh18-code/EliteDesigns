"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ChevronDown, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { withBasePath } from "@/lib/base-path";
import { CONCEPTS, servicePath } from "@/lib/services-3d/config";

// The three 3D service pages: Photo Shoots, Video & Design, Digital Tech.
const servicesMenu = CONCEPTS.map((service) => ({
  title: service.menuLabel,
  href: servicePath(service),
  items: service.services,
}));

const navLinks = [
  { label: "Our Solutions", hasDropdown: true },
  { label: "Works", href: "/works" },
  { label: "About", href: "/about" },
  { label: "Testimonials" },
];

const ACTIVE_INDEX = 0; // "Our Solutions" is the current/default-active nav item

export default function Navbar() {
  const [servicesOpen, setServicesOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoVisible, setLogoVisible] = useState(true);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const highlightedIndex = hoveredIndex ?? ACTIVE_INDEX;
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoveredIndexRef = useRef<number | null>(null);

  const openServicesMenu = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setServicesOpen(true);
  };

  const closeServicesMenu = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setServicesOpen(false);
  };

  const scheduleServicesClose = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => setServicesOpen(false), 200);
  };

  useEffect(() => {
    let last = window.scrollY;
    let visible = true;
    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - last;
      last = y;
      let next = visible;
      if (y <= 8) next = true;
      else if (delta > 6) next = false;
      else if (delta < -6) next = true;
      if (next === visible) return;
      visible = next;
      setLogoVisible(next);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 flex items-center justify-center px-4 pt-6">
      {/* Logo — standalone, outside the pill, top-left corner */}
      <Link
        href="/"
        className={cn(
          "absolute top-6 bottom-0 left-4 z-10 flex items-center transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:left-6 lg:left-10",
          logoVisible
            ? "translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-3 opacity-0"
        )}
      >
        <motion.span
          whileHover={{ scale: 1.05 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="block"
        >
          <Image
            src={withBasePath("/logo-elite-designs-white.png")}
            alt="Elite Designs"
            width={200}
            height={79}
            className="h-12 w-auto"
            priority
          />
        </motion.span>
      </Link>

      <div className="relative w-full max-w-3xl">
        <nav className="isolate relative z-10 mx-auto flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-2 py-2 shadow-2xl backdrop-blur-2xl">
          <div
            className="relative z-10 hidden items-center gap-1 lg:flex"
            onMouseLeave={() => {
              hoveredIndexRef.current = null;
              setHoveredIndex(null);
              scheduleServicesClose();
            }}
          >
            {navLinks.map((link, index) => (
              <div
                key={link.label}
                className="relative"
                onMouseEnter={() => {
                  hoveredIndexRef.current = index;
                  setHoveredIndex(index);
                  if (link.hasDropdown) {
                    openServicesMenu();
                  } else {
                    closeServicesMenu();
                  }
                }}
              >
                {highlightedIndex === index && (
                  <motion.span
                    layoutId="nav-hover-pill"
                    className="absolute inset-0 rounded-full bg-gradient-to-b from-[#a5db55] to-[#6fa82f] shadow-md shadow-[#8CC63F]/30"
                    transition={{ type: "spring", stiffness: 500, damping: 35 }}
                  />
                )}
                <Link
                  href={link.href ?? "#"}
                  className={cn(
                    "relative z-10 flex items-center gap-1 rounded-full px-3.5 py-2 text-sm font-medium transition-colors duration-300",
                    highlightedIndex === index
                      ? "text-neutral-950"
                      : "text-neutral-300 hover:text-white"
                  )}
                >
                  {link.label}
                  {link.hasDropdown && (
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 transition-transform duration-300",
                        link.label === "Our Solutions" && servicesOpen && "rotate-180"
                      )}
                    />
                  )}
                </Link>
              </div>
            ))}
          </div>

          <motion.a
            href="#"
            whileHover={{
              scale: 1.04,
              boxShadow: "0 0 24px rgba(140,198,63,0.6)",
            }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: "spring", stiffness: 400, damping: 22 }}
            className="relative z-10 hidden shrink-0 items-center rounded-full bg-gradient-to-b from-[#a5db55] to-[#6fa82f] px-5 py-2.5 text-sm font-semibold text-neutral-950 shadow-lg shadow-[#8CC63F]/40 lg:inline-flex"
          >
            Book a call
          </motion.a>

          <button
            onClick={() => setMobileOpen((open) => !open)}
            className="relative z-10 inline-flex items-center justify-center rounded-full p-2 text-white transition-transform duration-300 active:scale-90 lg:hidden"
            aria-label="Toggle menu"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </nav>

        {/* Services mega menu — desktop. No backdrop-blur here on purpose:
            the nav pill above already keeps a live backdrop-blur layer over
            the playing hero video at all times, and a second blurred layer
            this close to it — at any hover/animation timing — compounds
            into a visible glitch in the pill. A solid, layered dark panel
            reads just as premium without that risk. */}
        <AnimatePresence>
          {servicesOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              onMouseEnter={() => {
                const current = hoveredIndexRef.current;
                const dropdownIndex = navLinks.findIndex((link) => link.hasDropdown);
                if (current !== null && current !== dropdownIndex) return;
                openServicesMenu();
              }}
              onMouseLeave={scheduleServicesClose}
              style={{ willChange: "opacity, transform" }}
              className="isolate absolute top-full right-0 left-0 z-20 mt-9 hidden overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-b from-neutral-950/98 to-neutral-900/98 p-8 shadow-2xl lg:block"
            >
              <div className="grid grid-cols-3 gap-10">
                {servicesMenu.map((col, colIdx) => (
                  <motion.div
                    key={col.title}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.3,
                      delay: 0.05 + colIdx * 0.05,
                      ease: "easeOut",
                    }}
                  >
                    <Link
                      href={col.href}
                      onClick={closeServicesMenu}
                      className="group flex items-center gap-2 text-lg font-bold text-white"
                    >
                      <span className="transition-colors duration-300 group-hover:text-[#8CC63F]">
                        {col.title}
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:translate-x-1.5" />
                    </Link>
                    <ul className="mt-4 space-y-3">
                      {col.items.map((item) => (
                        <li key={item}>
                          <Link
                            href={col.href}
                            onClick={closeServicesMenu}
                            className="group/item inline-flex items-center text-sm text-neutral-400 transition-colors duration-300 hover:text-white"
                          >
                            <span className="transition-transform duration-300 group-hover/item:translate-x-1">
                              {item}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile menu */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
              className="absolute top-full right-0 left-0 z-20 mt-4 overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-b from-neutral-950/98 to-neutral-900/98 shadow-2xl lg:hidden"
            >
              <div className="flex flex-col gap-1 p-4">
                {navLinks.map((link, index) => (
                  <Link
                    key={link.label}
                    href={link.href ?? "#"}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium transition-colors duration-300",
                      index === ACTIVE_INDEX
                        ? "bg-gradient-to-b from-[#a5db55] to-[#6fa82f] text-neutral-950"
                        : "text-neutral-200 hover:bg-white/5 hover:text-white"
                    )}
                  >
                    {link.label}
                    {link.hasDropdown && <ChevronDown className="h-4 w-4" />}
                  </Link>
                ))}
                <a
                  href="#"
                  className="mt-2 inline-flex items-center justify-center rounded-full bg-gradient-to-b from-[#a5db55] to-[#6fa82f] px-5 py-3 text-sm font-semibold text-neutral-950 shadow-lg shadow-[#8CC63F]/40"
                >
                  Book a call
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
