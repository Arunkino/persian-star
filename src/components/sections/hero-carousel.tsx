"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";
import { easeMachined } from "@/lib/motion";

export interface HeroSlide {
  /** Short name, used for the indicator button label. */
  name: string;
  src: string;
  alt: string;
}

const INTERVAL_MS = 5000;
const SLIDE_S = 1.1;

/**
 * Auto-advancing brand carousel for the hero frame. Slides always travel
 * forward (enter from the right, exit left). Autoplay pauses on hover/focus
 * and is off for reduced-motion users. All slides stay mounted so every image
 * is loaded before its first transition.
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
  const [paused, setPaused] = useState(false);
  const reduceMotion = useReducedMotion();

  const go = (next: number) => {
    if (next === index) return;
    setPrev(index);
    setIndex(next);
  };

  // Re-armed on every change, so a manual pick gets a full interval too.
  useEffect(() => {
    if (paused || reduceMotion || slides.length < 2) return;
    const id = window.setTimeout(() => {
      setPrev(index);
      setIndex((index + 1) % slides.length);
    }, INTERVAL_MS);
    return () => window.clearTimeout(id);
  }, [index, paused, reduceMotion, slides.length]);

  const transition = reduceMotion
    ? { duration: 0 }
    : { duration: SLIDE_S, ease: easeMachined };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Our own brands"
      className="absolute inset-0"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <motion.div
        style={{ y: parallaxY }}
        className="absolute inset-0"
        aria-live={paused || reduceMotion ? "polite" : "off"}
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
              transition={transition}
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

      {slides.length > 1 && (
        <div className="absolute inset-x-0 bottom-5 z-10 flex justify-center gap-2">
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
