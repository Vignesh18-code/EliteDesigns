"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { HoverBorderGradient } from "@/components/ui/hover-border-gradient";
import { cn } from "@/lib/utils";
import { withBasePath } from "@/lib/base-path";

const workItems = [
  { video: withBasePath("/work/vastra-menswear.mp4") },
  { video: withBasePath("/work/reel-1.mp4") },
  { video: withBasePath("/work/reel-2.mp4") },
  { video: withBasePath("/work/reel-3.mp4") },
  { video: withBasePath("/work/reel-4.mp4") },
  { video: withBasePath("/work/reel-5.mp4") },
  { video: withBasePath("/work/reel-6.mp4") },
];

// Same camera and curve as the UX India photo rail:
// perspective camera fov 75 at z = 2, curve uniform 8.
const CAMERA_FOV = 75;
const CAMERA_Z = 2;
const CURVE = 8;
const GAP = 42;
const SPEED = 22;
const VIDEO_ASPECT = 9 / 16;
const CORNER_RATIO = 39 / 522;
const BASE_ZOOM = 1.14;
const CENTER_ZOOM = 0.12;
const MAX_FACTOR = 2.4;
const SPOT_MS = 840;
const VISIBLE_WORLD_H =
  2 * Math.tan(((CAMERA_FOV * Math.PI) / 180) / 2) * CAMERA_Z;

const scratchPads = new WeakMap<HTMLElement, HTMLCanvasElement>();
const paintedStamp = new WeakMap<HTMLElement, string>();

type Box = { x: number; y: number; w: number; h: number };

type Spot = {
  key: string;
  index: number;
  from: Box;
  progress: number;
  target: number;
  animFrom: number;
  animStart: number;
};

function metricsFor(stageHeight: number) {
  const pxPerWorld = stageHeight / VISIBLE_WORLD_H;
  return {
    pxPerWorld,
    baseH: pxPerWorld * BASE_ZOOM,
    cardW: pxPerWorld * VIDEO_ASPECT * BASE_ZOOM,
  };
}

const initialMetrics = metricsFor(640);

function WorkCard({
  cardKey,
  index,
  cardW,
  baseH,
  isPlaying,
  isMuted,
  onTogglePlay,
  onToggleMute,
}: {
  cardKey: string;
  index: number;
  cardW: number;
  baseH: number;
  isPlaying: boolean;
  isMuted: boolean;
  onTogglePlay: () => void;
  onToggleMute: () => void;
}) {
  return (
    <div
      data-work-card
      data-index={index}
      data-card-key={cardKey}
      className="group relative h-full shrink-0"
      style={{ width: cardW, marginRight: GAP, transformOrigin: "center center" }}
    >
      <div
        data-hit
        aria-hidden
        className="absolute inset-x-0 top-1/2"
        style={{ height: baseH, transform: "translateY(-50%)" }}
      />
      <div
        className="work-card-face pointer-events-none absolute inset-0"
      >
        <canvas className="h-full w-full" />
        <div className="absolute inset-0 flex items-center justify-center">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? "Pause" : "Play"}
            className={cn(
              "pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-b from-[#a5db55] to-[#6fa82f] shadow-lg shadow-[#8CC63F]/40 transition-all duration-300 ease-out hover:scale-110",
              isPlaying && "opacity-0 group-hover:opacity-100"
            )}
          >
            {isPlaying ? (
              <Pause className="h-5 w-5 fill-neutral-950 text-neutral-950" />
            ) : (
              <Play className="ml-0.5 h-5 w-5 fill-neutral-950 text-neutral-950" />
            )}
          </button>
        </div>
        <button
          type="button"
          data-mute
          onClick={onToggleMute}
          aria-label={isMuted ? "Unmute" : "Mute"}
          className="pointer-events-auto absolute right-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors duration-300 hover:bg-black/70"
        >
          {isMuted ? (
            <VolumeX className="h-4 w-4" />
          ) : (
            <Volume2 className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  );
}

function curveFactor(screenX: number, centerX: number, pxPerWorld: number) {
  const worldX = (screenX - centerX) / pxPerWorld;
  return Math.min(MAX_FACTOR, 1 + (CURVE / 100) * worldX * worldX);
}

function easeOut(t: number) {
  const p = Math.min(1, Math.max(0, t));
  return 1 - (1 - p) ** 3;
}

function featuredBox(): Box {
  const viewW = document.documentElement.clientWidth;
  const viewH = window.innerHeight;
  let height = Math.min(viewH * 0.76, 820);
  let width = height * VIDEO_ASPECT;
  const maxWidth = Math.min(viewW - 80, 460);
  if (width > maxWidth) {
    width = maxWidth;
    height = width / VIDEO_ASPECT;
  }
  return {
    x: (viewW - width) / 2,
    y: Math.max(88, (viewH - height) / 2),
    w: width,
    h: height,
  };
}

function lerpBox(from: Box, to: Box, t: number): Box {
  return {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t,
    w: from.w + (to.w - from.w) * t,
    h: from.h + (to.h - from.h) * t,
  };
}

function paintCard(
  card: HTMLElement,
  video: HTMLVideoElement | null,
  stageH: number,
  baseH: number,
  pxPerWorld: number,
  centerX: number,
  rect: { left: number; width: number; right: number },
  live: boolean
) {
  const canvas = card.querySelector("canvas");
  if (!canvas) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cardW = rect.width;
  const bitmapW = Math.max(1, Math.round(cardW * dpr));
  const bitmapH = Math.max(1, Math.round(stageH * dpr));
  if (canvas.width !== bitmapW) canvas.width = bitmapW;
  if (canvas.height !== bitmapH) canvas.height = bitmapH;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cardW, stageH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  let scratch = scratchPads.get(card);
  if (!scratch) {
    scratch = document.createElement("canvas");
    scratchPads.set(card, scratch);
  }
  const sourceW = Math.max(1, Math.round(cardW * dpr));
  const sourceH = Math.max(1, Math.round(baseH * dpr));
  if (scratch.width !== sourceW || scratch.height !== sourceH) {
    scratch.width = sourceW;
    scratch.height = sourceH;
    paintedStamp.delete(card);
  }

  const stamp =
    video && video.readyState >= 2 ? `${video.paused}:${video.currentTime}` : "empty";
  const frozen = !live && paintedStamp.get(card) && paintedStamp.get(card) !== "empty";
  if (!frozen && paintedStamp.get(card) !== stamp) {
    const source = scratch.getContext("2d");
    if (!source) return;
    source.setTransform(dpr, 0, 0, dpr, 0, 0);
    source.imageSmoothingEnabled = true;
    source.imageSmoothingQuality = "high";
    source.clearRect(0, 0, cardW, baseH);
    if (video && video.readyState >= 2) {
      source.drawImage(video, 0, 0, cardW, baseH);
    } else {
      source.fillStyle = "#171717";
      source.fillRect(0, 0, cardW, baseH);
    }
    paintedStamp.set(card, stamp);
  }

  const radius = Math.min(cardW * CORNER_RATIO, baseH / 5);
  const topAt = (x: number) => {
    const factor = curveFactor(rect.left + x, centerX, pxPerWorld);
    return (stageH - baseH * factor) / 2;
  };
  const bottomAt = (x: number) => {
    const factor = curveFactor(rect.left + x, centerX, pxPerWorld);
    return (stageH + baseH * factor) / 2;
  };

  const trace = () => {
    const right = cardW;
    ctx.beginPath();
    ctx.moveTo(radius, topAt(radius));
    for (let x = Math.ceil(radius); x <= right - radius; x += 1) {
      ctx.lineTo(x, topAt(x));
    }
    ctx.quadraticCurveTo(right, topAt(right), right, topAt(right) + radius);
    ctx.lineTo(right, bottomAt(right) - radius);
    ctx.quadraticCurveTo(right, bottomAt(right), right - radius, bottomAt(right - radius));
    for (let x = Math.floor(right - radius); x >= radius; x -= 1) {
      ctx.lineTo(x, bottomAt(x));
    }
    ctx.quadraticCurveTo(0, bottomAt(0), 0, bottomAt(0) - radius);
    ctx.lineTo(0, topAt(0) + radius);
    ctx.quadraticCurveTo(0, topAt(0), radius, topAt(radius));
    ctx.closePath();
  };

  ctx.save();
  trace();
  ctx.clip();
  const slice = 2;
  for (let x = 0; x < cardW; x += slice) {
    const span = Math.min(slice, cardW - x);
    const factor = curveFactor(rect.left + x + span / 2, centerX, pxPerWorld);
    const destH = baseH * factor;
    const destY = (stageH - destH) / 2;
    ctx.drawImage(
      scratch,
      x * dpr,
      0,
      span * dpr,
      baseH * dpr,
      x,
      destY,
      span,
      destH
    );
  }
  ctx.restore();

  trace();
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 1;
  ctx.stroke();

  const edge = Math.max(curveFactor(rect.left, centerX, pxPerWorld), curveFactor(rect.right, centerX, pxPerWorld));
  const hit = card.querySelector<HTMLElement>("[data-hit]");
  if (hit) {
    hit.style.transform = `translateY(-50%) scaleY(${edge})`;
  }
  const mute = card.querySelector<HTMLElement>("[data-mute]");
  if (mute) {
    mute.style.top = `${Math.max(8, topAt(cardW) + 10)}px`;
  }
}

function paintSpotlight(
  canvas: HTMLCanvasElement,
  video: HTMLVideoElement | null,
  box: Box,
  travel: number
) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;
  const bitmapW = Math.max(1, Math.round(width * dpr));
  const bitmapH = Math.max(1, Math.round(height * dpr));
  if (canvas.width !== bitmapW) canvas.width = bitmapW;
  if (canvas.height !== bitmapH) canvas.height = bitmapH;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const radius = Math.min(box.w * CORNER_RATIO, box.h / 5);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.w, box.h, radius);
  ctx.shadowColor = `rgba(0,0,0,${0.28 + 0.34 * travel})`;
  ctx.shadowBlur = 16 + 42 * travel;
  ctx.shadowOffsetY = 10 + 18 * travel;
  ctx.fillStyle = "#141414";
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.clip();
  if (video && video.readyState >= 2) {
    const sourceW = video.videoWidth || 9;
    const sourceH = video.videoHeight || 16;
    const cover = Math.max(box.w / sourceW, box.h / sourceH);
    const drawW = sourceW * cover;
    const drawH = sourceH * cover;
    ctx.drawImage(
      video,
      box.x + (box.w - drawW) / 2,
      box.y + (box.h - drawH) / 2,
      drawW,
      drawH
    );
  }
  ctx.restore();

  ctx.beginPath();
  ctx.roundRect(box.x + 0.5, box.y + 0.5, box.w - 1, box.h - 1, radius);
  ctx.strokeStyle = "rgba(255,255,255,0.2)";
  ctx.lineWidth = 1;
  ctx.stroke();
}

export default function OurWork() {
  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const videosRef = useRef<(HTMLVideoElement | null)[]>([]);
  const activeKeyRef = useRef<string | null>(null);
  const activeIndexRef = useRef<number | null>(null);
  const spotRef = useRef<Spot | null>(null);
  const backdropRef = useRef<HTMLButtonElement>(null);
  const spotCanvasRef = useRef<HTMLCanvasElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const dismissRef = useRef<() => void>(() => {});
  const [playing, setPlaying] = useState<boolean[]>(() => workItems.map(() => false));
  const [muted, setMuted] = useState<boolean[]>(() => workItems.map(() => false));
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [layout, setLayout] = useState({
    repeats: 3,
    cardW: initialMetrics.cardW,
    baseH: initialMetrics.baseH,
  });

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const fit = () => {
      const { cardW, baseH } = metricsFor(stage.clientHeight || 640);
      const perSet = workItems.length * (cardW + GAP);
      const repeats = Math.max(2, Math.ceil(stage.clientWidth / perSet));
      setLayout((prev) => {
        if (
          prev.repeats === repeats &&
          Math.abs(prev.cardW - cardW) < 0.5 &&
          Math.abs(prev.baseH - baseH) < 0.5
        ) {
          return prev;
        }
        return { repeats, cardW, baseH };
      });
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    if (!track || !stage) return;
    const pxPerWorld = (stage.clientHeight || 640) / VISIBLE_WORLD_H;
    const speedPx = SPEED * 1e-2 * pxPerWorld;
    const half = track.scrollWidth / 2;
    if (speedPx > 0 && half > 0) {
      track.style.animationDuration = `${(half / speedPx).toFixed(2)}s`;
    }
  }, [layout]);

  useEffect(() => {
    if (activeKey === null) return;
    const previousOverflow = document.body.style.overflow;
    const previousPad = document.body.style.paddingRight;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismissRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPad;
      window.removeEventListener("keydown", onKey);
    };
  }, [activeKey]);

  useEffect(() => {
    const stage = stageRef.current;
    const track = trackRef.current;
    if (!stage || !track) return;

    let frame = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const draw = (now: number) => {
      if (!document.hidden) {
        const spot = spotRef.current;
        let settling = false;
        if (spot && spot.animStart === 0 && spotCanvasRef.current) {
          spot.animStart = now;
          if (spot.target === 1) {
            const hit = track
              .querySelector<HTMLElement>(`[data-card-key="${spot.key}"]`)
              ?.querySelector<HTMLElement>("[data-hit]");
            if (hit) {
              const home = hit.getBoundingClientRect();
              spot.from = { x: home.left, y: home.top, w: home.width, h: home.height };
            }
          }
        }
        if (spot && spot.target === 0) {
          const hit = track
            .querySelector<HTMLElement>(`[data-card-key="${spot.key}"]`)
            ?.querySelector<HTMLElement>("[data-hit]");
          if (hit) {
            const home = hit.getBoundingClientRect();
            spot.from = { x: home.left, y: home.top, w: home.width, h: home.height };
          }
        }
        if (spot && spot.animStart !== 0) {
          const duration = reduced.matches ? 0 : SPOT_MS;
          const elapsed =
            duration === 0 ? 1 : Math.min(1, (now - spot.animStart) / duration);
          spot.progress = spot.animFrom + (spot.target - spot.animFrom) * easeOut(elapsed);
          settling = spot.target === 0 && elapsed >= 1;
        }

        const stageRect = stage.getBoundingClientRect();
        const pxPerWorld = stageRect.height / VISIBLE_WORLD_H;
        const baseH = pxPerWorld * BASE_ZOOM;
        const centerX = stageRect.left + stageRect.width / 2;
        const cards = track.querySelectorAll<HTMLElement>("[data-work-card]");
        const trackLeft = track.getBoundingClientRect().left;

        cards.forEach((card) => {
          const width = card.offsetWidth;
          const left = trackLeft + card.offsetLeft;
          const rect = { left, width, right: left + width };
          const lifted = spot?.key === card.dataset.cardKey;
          if (lifted && spot) {
            const presence = 1 - Math.min(1, spot.progress / 0.35);
            card.style.opacity = String(0.34 + 0.66 * presence);
          } else if (card.style.opacity) {
            card.style.opacity = "";
          }
          if (rect.right < -80 || rect.left > window.innerWidth + 80) return;
          const index = Number(card.dataset.index);
          const video = videosRef.current[index] ?? null;

          const midWorld = (rect.left + rect.width / 2 - centerX) / pxPerWorld;
          const proximity = Math.exp(-(midWorld * midWorld) / 2.6);
          card.style.transform = `scale(${1 + CENTER_ZOOM * proximity})`;
          card.style.zIndex = String(Math.round(proximity * 4));

          const live =
            !video || video.paused || (spot?.target === 0 && lifted);
          try {
            paintCard(card, video, stageRect.height, baseH, pxPerWorld, centerX, rect, live);
          } catch {
            // Keep the rest of the row moving if one card fails to paint.
          }
        });

        if (spot && settling) {
          const home = track.querySelector<HTMLElement>(`[data-card-key="${spot.key}"]`);
          if (home) home.style.opacity = "";
          const canvas = spotCanvasRef.current;
          const context = canvas?.getContext("2d");
          if (canvas && context) {
            context.setTransform(1, 0, 0, 1, 0, 0);
            context.clearRect(0, 0, canvas.width, canvas.height);
          }
          const video = videosRef.current[spot.index] ?? null;
          spotRef.current = null;
          activeKeyRef.current = null;
          activeIndexRef.current = null;
          setActiveKey(null);
          setActiveIndex(null);
          video?.pause();
        } else if (
          spot &&
          spot.animStart !== 0 &&
          spotCanvasRef.current &&
          backdropRef.current &&
          controlsRef.current
        ) {
          const box = lerpBox(spot.from, featuredBox(), spot.progress);
          backdropRef.current.style.opacity = String(spot.progress);
          backdropRef.current.style.backgroundColor = "rgba(0,0,0,0.62)";
          backdropRef.current.style.backdropFilter = "blur(42px)";
          backdropRef.current.style.setProperty("-webkit-backdrop-filter", "blur(42px)");
          paintSpotlight(
            spotCanvasRef.current,
            videosRef.current[spot.index] ?? null,
            box,
            spot.progress
          );
          controlsRef.current.style.width = `${box.w}px`;
          controlsRef.current.style.height = `${box.h}px`;
          controlsRef.current.style.transform = `translate3d(${box.x}px, ${box.y}px, 0)`;
          controlsRef.current.style.visibility = "visible";
        }

        const hold = activeKeyRef.current !== null ? "paused" : "running";
        if (track.dataset.hold !== hold) {
          track.dataset.hold = hold;
          track.style.animationPlayState = hold === "paused" ? "paused" : "";
        }
      }
      frame = window.requestAnimationFrame(draw);
    };

    frame = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const measureCard = (cardKey: string): Box | null => {
    const card = trackRef.current?.querySelector<HTMLElement>(
      `[data-card-key="${cardKey}"]`
    );
    const hit = card?.querySelector<HTMLElement>("[data-hit]");
    if (!hit) return null;
    const box = hit.getBoundingClientRect();
    if (box.width < 2 || box.height < 2) return null;
    return { x: box.left, y: box.top, w: box.width, h: box.height };
  };

  const dismiss = () => {
    const spot = spotRef.current;
    if (!spot || spot.target === 0) return;
    const home = measureCard(spot.key);
    if (home) spot.from = home;
    spot.target = 0;
    spot.animFrom = spot.progress;
    spot.animStart = 0;
  };
  dismissRef.current = dismiss;

  const togglePlay = (cardKey: string, index: number) => {
    const video = videosRef.current[index];
    const track = trackRef.current;
    if (!video || !track) return;

    if (activeKeyRef.current === cardKey) {
      dismiss();
      return;
    }
    if (spotRef.current) return;

    track.dataset.hold = "paused";
    track.style.animationPlayState = "paused";
    const from = measureCard(cardKey);
    if (!from) {
      track.dataset.hold = "running";
      track.style.animationPlayState = "";
      return;
    }

    videosRef.current.forEach((item, itemIndex) => {
      if (item && itemIndex !== index && !item.paused) item.pause();
    });

    activeKeyRef.current = cardKey;
    activeIndexRef.current = index;
    spotRef.current = {
      key: cardKey,
      index,
      from,
      progress: 0,
      target: 1,
      animFrom: 0,
      animStart: 0,
    };
    setActiveKey(cardKey);
    setActiveIndex(index);

    const abort = () => {
      spotRef.current = null;
      activeKeyRef.current = null;
      activeIndexRef.current = null;
      setActiveKey(null);
      setActiveIndex(null);
    };

    void video.play().catch(() => {
      video.muted = true;
      setMuted((current) => {
        const next = [...current];
        next[index] = true;
        return next;
      });
      void video.play().catch(abort);
    });
  };

  const toggleMute = (index: number) => {
    const video = videosRef.current[index];
    if (!video) return;
    video.muted = !video.muted;
    setMuted((current) => {
      const next = [...current];
      next[index] = video.muted;
      return next;
    });
  };

  const cards = Array.from({ length: layout.repeats * 2 }, (_, copy) =>
    workItems.map((item, index) => ({ item, index, key: `${copy}-${index}` }))
  ).flat();

  return (
    <section id="work" className="relative pt-10 pb-16">
      <div className="relative flex flex-col items-center">
        <HoverBorderGradient
          containerClassName="rounded-full"
          as="button"
          className="bg-white text-black dark:bg-black dark:text-white"
        >
          <span className="text-sm font-medium">Our Work</span>
        </HoverBorderGradient>

        {workItems.map((item, index) => (
          <video
            key={item.video}
            ref={(node) => {
              videosRef.current[index] = node;
            }}
            src={item.video}
            playsInline
            loop
            preload="auto"
            muted={muted[index]}
            aria-hidden
            className="pointer-events-none absolute h-px w-px opacity-0"
            onLoadedData={(event) => {
              const video = event.currentTarget;
              if (video.dataset.primed === "1") return;
              video.dataset.primed = "1";
              if (video.currentTime < 0.04) video.currentTime = 0.2;
            }}
            onPlay={() =>
              setPlaying((current) => {
                const next = [...current];
                next[index] = true;
                return next;
              })
            }
            onPause={() => {
              setPlaying((current) => {
                const next = [...current];
                next[index] = false;
                return next;
              });
            }}
          />
        ))}

        <div
          ref={stageRef}
          className="group/marquee relative mt-8 h-[640px] w-full overflow-hidden"
        >
          <div
            ref={trackRef}
            className={cn(
              "work-marquee-track relative flex h-full w-max items-stretch",
              activeKey && "is-playing"
            )}
          >
            {cards.map((card) => (
              <WorkCard
                key={card.key}
                cardKey={card.key}
                index={card.index}
                cardW={layout.cardW}
                baseH={layout.baseH}
                isPlaying={playing[card.index] && activeKey === card.key}
                isMuted={muted[card.index]}
                onTogglePlay={() => togglePlay(card.key, card.index)}
                onToggleMute={() => toggleMute(card.index)}
              />
            ))}
          </div>
        </div>
      </div>
      {activeKey !== null &&
        activeIndex !== null &&
        createPortal(
          <div className="fixed inset-0 z-[60]">
            <button
              ref={backdropRef}
              type="button"
              aria-label="Close video"
              className="absolute inset-0 cursor-default"
              onClick={() => dismissRef.current()}
            />
            <canvas
              ref={spotCanvasRef}
              aria-hidden
              className="pointer-events-none absolute inset-0 h-full w-full"
            />
            <div
              ref={controlsRef}
              className="invisible absolute top-0 left-0 z-10"
              onClick={() => dismissRef.current()}
            >
              <button
                type="button"
                aria-label="Pause"
                className="absolute top-1/2 left-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-gradient-to-b from-[#a5db55] to-[#6fa82f] shadow-lg shadow-[#8CC63F]/40"
              >
                <Pause className="h-5 w-5 fill-neutral-950 text-neutral-950" />
              </button>
              <button
                type="button"
                aria-label={muted[activeIndex] ? "Unmute" : "Mute"}
                className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors duration-300 hover:bg-black/70"
                onClick={(event) => {
                  event.stopPropagation();
                  toggleMute(activeIndex);
                }}
              >
                {muted[activeIndex] ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
