"use client";

import Image from "next/image";
import {
  cubicBezier,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import { useEffect, useRef } from "react";
import { useUncovered } from "./useUncovered";
import { clsx } from "clsx";

/** Where the pill starts, in Figma frame px (the navbar line, near the top). */
const DROP_START_Y = 40;
/** Fall distance on the responsive (px) layout. */
const RESPONSIVE_DROP_PX = 320;
/** Time the pill takes to fall, flip and settle. */
const DROP_SECONDS = 4.5;
/** Beat at the settled position before the same drop starts again. */
const SETTLE_HOLD_SECONDS = 0.8;
/** Soft ease-out with a small overshoot (the settle). Not front-loaded. */
const DROP_EASE = cubicBezier(0.4, 0.3, 0.3, 1.12);
const REDUCED_EASE = cubicBezier(0, 0, 0.58, 1);
/** Longest time step one frame may advance. Keeps a slow frame (hydration,
 *  heavy page) from skipping the animation. */
const MAX_STEP = 1 / 30;
/** Full flips while falling (1 = one 360deg turn). */
const SPIN_TURNS = 1;

/**
 * The two floating pills that flank the name — Figma nodes 1:27 and 1:29.
 *
 * Shared geometry: 40px tall, radius 100, fill #010101, 1px
 * rgba(255,255,255,0.1) stroke, glow shadow `1px 1px 40px 1px
 * rgba(255,255,255,0.2)`. They differ in stroke style ("Hello" is solid,
 * "Open to Work" dashed), width, rotation and label type: "Hello" is
 * SF Pro Bold 14 / +0.28, "Open to Work" is Inter Medium 16 / +0.32 —
 * each matches its own Figma node exactly.
 *
 * Placement mirrors Figma: an absolute wrapper positioned at the node's
 * measured centre (centerX/centerY in 1920x1148 frame coords), and a
 * rotated child inside it — keeping the centring transform in CSS, out of
 * Framer's hands (Framer writes `transform` inline, so a Tailwind
 * `-translate-x-1/2` on the same element would be overwritten).
 *
 * Motion: each pill drops in from the top (navbar line), flipping end over
 * end as it falls, then eases to a stop with a small bounce and settles at
 * its Figma position and rotation, holds briefly, then resets to the start and
 * drops again — continuously. One `progress` value (0 -> 1) drives y, rotation
 * and opacity, so they always stay in sync. Both pills use the same `delay`,
 * so they land together on every cycle. With prefers-reduced-motion the pill
 * drops once and sits still.
 */
export default function HeroPill({
  label,
  rotate,
  variant,
  withStatusDot = false,
  delay = 0,
  centerX,
  centerY,
  widthPx,
  responsive = false,
  spinDirection = 1,
}: {
  label: string;
  rotate: number;
  variant: "solid" | "dashed";
  withStatusDot?: boolean;
  delay?: number;
  centerX?: number;
  centerY?: number;
  widthPx?: number;
  responsive?: boolean;
  /** 1 = clockwise flip, -1 = counter-clockwise. */
  spinDirection?: 1 | -1;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  // Wait until the hero is really visible (not hidden under a loader).
  const visible = useUncovered(ref);

  // 0 = up at the navbar, 1 = settled. Ease overshoots slightly past 1 so the
  // pill dips a touch below its spot and swings back (the "settle").
  const progress = useMotionValue(0);

  // Reduced motion: no flip and no bounce, only a short, calm drop + fade, so
  // the entrance is still visible (it never fully switches off).
  useEffect(() => {
    let raf = 0;
    const duration = reduced ? 0.9 : DROP_SECONDS;
    const ease = reduced ? REDUCED_EASE : DROP_EASE;

    // Hand-driven timeline instead of animate(): time advances by at most
    // MAX_STEP per frame, so a blocked main thread on page load can no longer
    // swallow the animation before the first paint.
    const play = () => {
      cancelAnimationFrame(raf);
      progress.set(0);
      let elapsed = 0;
      let last = 0;
      const tick = (now: number) => {
        if (!last) last = now;
        elapsed += Math.min((now - last) / 1000, MAX_STEP);
        last = now;
        // Loop: settle, hold for a beat, then replay from the start point.
        if (!reduced && elapsed >= delay + duration + SETTLE_HOLD_SECONDS) {
          elapsed = 0;
        }
        const t = (elapsed - delay) / duration;
        if (reduced && t >= 1) {
          progress.set(1);
          return;
        }
        progress.set(t <= 0 ? 0 : ease(Math.min(t, 1)));
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    // Start only once the hero is visible (loader gone) and painted.
    let startRaf = 0;
    if (visible) {
      startRaf = requestAnimationFrame(() => {
        startRaf = requestAnimationFrame(play);
      });
    }

    // DEBUG helper: type `__replayPills()` in the browser console to replay
    // the drop without reloading. Safe to delete once you are happy.
    const w = window as unknown as {
      __pillReplays?: Set<() => void>;
      __replayPills?: () => void;
    };
    const replays = (w.__pillReplays ??= new Set());
    replays.add(play);
    w.__replayPills = () => replays.forEach((fn) => fn());

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(startRaf);
      replays.delete(play);
    };
  }, [reduced, delay, progress, visible]);

  const dropScale = reduced ? 0.25 : 1;
  const turns = reduced ? 0 : SPIN_TURNS;
  const dropFrame =
    Math.max((centerY ?? DROP_START_Y) - DROP_START_Y, 0) * dropScale;
  const y = useTransform(progress, (p) =>
    responsive
      ? `${-RESPONSIVE_DROP_PX * dropScale * (1 - p)}px`
      : `calc(${-dropFrame * (1 - p)} * var(--fig))`,
  );
  // Only the EXTRA flip lives here; the pill's own tilt stays static on the
  // inner [data-hero-pill] element, so nothing that targets data-hero-pill
  // (CSS keyframes, GSAP, ...) can fight with the drop animation.
  const spin = useTransform(
    progress,
    (p) => spinDirection * 360 * turns * (1 - p),
  );
  const opacity = useTransform(progress, [0, 0.12], [0, 1], { clamp: true });

  const pill = (
    <motion.div ref={ref} style={{ y, rotate: spin, opacity }}>
     <div data-hero-pill style={{ rotate: `${rotate}deg` }}>
      <div
        className={clsx(
          "relative grid place-items-center overflow-hidden rounded-[var(--radius-pill)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] glow-shadow",
          variant === "dashed" ? "border-dashed" : "border-solid",
          responsive && "h-9 px-4",
          responsive && withStatusDot && "pl-8",
        )}
        style={
          responsive
            ? undefined
            : {
                width: `calc(${widthPx} * var(--fig))`,
                height: "calc(40 * var(--fig))",
                paddingLeft: withStatusDot
                  ? "calc(20 * var(--fig))"
                  : undefined,
              }
        }
      >
        {withStatusDot && (
          <Image
            src="/icons/status-dot.svg"
            alt=""
            width={14}
            height={14}
            className={clsx("absolute", responsive && "left-3 size-3.5")}
            style={
              responsive
                ? undefined
                : {
                    left: "calc(15 * var(--fig))",
                    top: "calc(12 * var(--fig))",
                    width: "calc(14 * var(--fig))",
                    height: "calc(14 * var(--fig))",
                  }
            }
          />
        )}
        <span
          className={clsx(
            "text-center whitespace-nowrap text-[var(--color-text)]",
            // Figma gives each chip its own label style: "Hello" is
            // SF Pro Bold 14 / +0.28, "Open to Work" is Inter Medium 16 / +0.32.
            variant === "solid" ? "font-display font-bold" : "font-medium",
            responsive && "text-[0.8125rem] tracking-[0.02em]",
          )}
          style={
            responsive
              ? undefined
              : {
                  fontSize:
                    variant === "solid"
                      ? "calc(14 * var(--fig))"
                      : "calc(16 * var(--fig))",
                  letterSpacing:
                    variant === "solid"
                      ? "calc(0.28 * var(--fig))"
                      : "calc(0.32 * var(--fig))",
                }
          }
        >
          {label}
        </span>
      </div>
     </div>
    </motion.div>
  );

  if (responsive) return pill;

  return (
    <div
      className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
      style={{
        marginLeft: `calc(${centerX! - 960} * var(--fig))`,
        marginTop: `calc(${centerY! - 574} * var(--fig))`,
      }}
    >
      {pill}
    </div>
  );
}