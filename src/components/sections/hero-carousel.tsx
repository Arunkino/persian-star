"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { motion, type MotionValue } from "motion/react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { easeMachined } from "@/lib/motion";

export interface HeroSlide {
  /** Short name, used for the indicator button label. */
  name: string;
  src: string;
  alt: string;
}

export const INTERVAL_MS = 5000;
const SLIDE_S = 1.1;

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const subscribeReducedMotion = (onChange: () => void) => {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
/** False on the server and during hydration, so server and client markup match. */
const usePrefersReducedMotion = () =>
  useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );

/**
 * Auto-advancing brand carousel for the hero frame. Slides always travel
 * forward (enter from the right, exit left). Autoplay pauses while the
 * carousel is hovered or holds focus, stops with the pause button, and is off
 * for reduced-motion users. All slides stay mounted so every image is loaded
 * before its first transition.
 */
export function HeroCarousel({
  slides,
  parallaxY,
  sizes,
}: {
  slides: HeroSlide[];
  /** Scroll-linked vertical offset applied to the image layer. */
  parallaxY?: MotionValue<number>;
  sizes: string;
}) {
  const [index, setIndex] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [stopped, setStopped] = useState(false);
  const reduceMotion = usePrefersReducedMotion();
  // Picks are ignored until the running slide finishes, so it never jumps.
  const busy = useRef(false);
  const holdForSlide = () => {
    busy.current = true;
    window.setTimeout(() => (busy.current = false), SLIDE_S * 1000);
  };

  const multiple = slides.length > 1;
  const autoplay = multiple && !reduceMotion && !stopped && !hovered && !focused;

  // Re-armed on every change, so a manual pick gets a full interval too.
  useEffect(() => {
    if (!autoplay) return;
    const id = window.setTimeout(() => {
      holdForSlide();
      setPrev(index);
      setIndex((index + 1) % slides.length);
    }, INTERVAL_MS);
    return () => window.clearTimeout(id);
  }, [autoplay, index, slides.length]);

  const go = (next: number) => {
    if (next === index || busy.current) return;
    if (!reduceMotion) holdForSlide();
    setPrev(index);
    setIndex(next);
  };

  const slideTransition = reduceMotion
    ? { duration: 0 }
    : { duration: SLIDE_S, ease: easeMachined };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Our own brands"
      className="absolute inset-0 bg-obsidian"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
    >
      <motion.div
        style={{ y: parallaxY }}
        className="absolute inset-0"
        aria-live={autoplay ? "off" : "polite"}
      >
        {slides.map((slide, i) => {
          const active = i === index;
          const exiting = i === prev && !active;
          return (
            <motion.div
              key={slide.src}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${slides.length}: ${slide.name}`}
              aria-hidden={!active}
              className="absolute inset-0"
              initial={false}
              animate={
                active
                  ? { x: prev === null ? "0%" : ["100%", "0%"] }
                  : exiting
                    ? { x: ["0%", "-100%"] }
                    : { x: "100%" }
              }
              // Slides not in the current move wait off-stage without sweeping across.
              transition={active || exiting ? slideTransition : { duration: 0 }}
            >
              <Image
                src={slide.src}
                alt={slide.alt}
                fill
                sizes={sizes}
                preload={i === 0}
                loading={i === 0 ? undefined : "eager"}
                className="object-cover"
              />
            </motion.div>
          );
        })}
      </motion.div>

      {multiple && (
        <div className="absolute inset-x-0 bottom-5 z-10 flex items-center justify-center gap-2">
          {!reduceMotion && (
            <button
              type="button"
              onClick={() => setStopped((s) => !s)}
              aria-label={stopped ? "Play slideshow" : "Pause slideshow"}
              className="mr-1 flex size-6 items-center justify-center rounded-full text-white/55 transition-colors hover:text-white"
            >
              {stopped ? (
                <Play className="size-3.5 fill-current" aria-hidden />
              ) : (
                <Pause className="size-3.5 fill-current" aria-hidden />
              )}
            </button>
          )}
          {slides.map((slide, i) => (
            <button
              key={slide.src}
              type="button"
              onClick={() => go(i)}
              aria-label={`Show ${slide.name}`}
              aria-current={i === index}
              className="group/dot flex h-6 items-center px-1"
            >
              <span
                className={cn(
                  "block h-1 rounded-full transition-all duration-500 ease-[var(--ease-machined)]",
                  i === index
                    ? "w-8 bg-vipex"
                    : "w-4 bg-white/35 group-hover/dot:bg-white/70",
                )}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
