"use client";

import { cubicBezier, useReducedMotion } from "framer-motion";
import { type CSSProperties, type ReactNode, useEffect, useRef } from "react";
import { useUncovered } from "./useUncovered";

/**
 * Same drop-flip-settle entrance as HeroPill, for elements that are already
 * positioned by CSS (the mobile / tablet pills in Hero.tsx).
 *
 * It renders ONE plain <div> with exactly the className / style it is given,
 * so layout and CSS classes are untouched. The motion is written onto the
 * element with the individual CSS properties `translate` and `rotate`, which
 * stack on top of the element's own `transform: rotate(...)` instead of
 * replacing it. After the drop settles it holds briefly, then replays from the
 * start point continuously; with reduced motion it runs once and the styles
 * are cleared, leaving the element exactly where the CSS put it.
 *
 * The drop distance is measured from the element's real position up to the top
 * edge of the hero, so it works at any phone / tablet size.
 */

const DROP_SECONDS = 4.5;
/** Beat at the settled position before the same drop starts again. */
const SETTLE_HOLD_SECONDS = 0.8;
const SPIN_TURNS = 1;
const DROP_EASE = cubicBezier(0.4, 0.3, 0.3, 1.12);
const REDUCED_EASE = cubicBezier(0, 0, 0.58, 1);
const MAX_STEP = 1 / 30;

export default function DropIn({
  delay = 0,
  spinDirection = 1,
  className,
  style,
  children,
}: {
  delay?: number;
  /** 1 = clockwise flip, -1 = counter-clockwise. */
  spinDirection?: 1 | -1;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const visible = useUncovered(ref);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const section = el.closest("section");
    const duration = reduced ? 0.9 : DROP_SECONDS;
    const ease = reduced ? REDUCED_EASE : DROP_EASE;
    const turns = reduced ? 0 : SPIN_TURNS;
    let raf = 0;
    let startRaf = 0;

    const play = () => {
      cancelAnimationFrame(raf);
      el.style.translate = "none";
      el.style.rotate = "none";
      const top =
        el.getBoundingClientRect().top -
        (section ? section.getBoundingClientRect().top : 0);
      const dropPx = Math.max(top, 0) * (reduced ? 0.25 : 1);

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
          el.style.translate = "";
          el.style.rotate = "";
          el.style.opacity = "1";
          return;
        }
        const p = t <= 0 ? 0 : ease(Math.min(t, 1));
        el.style.translate = `0 ${-dropPx * (1 - p)}px`;
        el.style.rotate = `${spinDirection * 360 * turns * (1 - p)}deg`;
        el.style.opacity = String(Math.min(p / 0.12, 1));
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    if (visible) {
      startRaf = requestAnimationFrame(() => {
        startRaf = requestAnimationFrame(play);
      });
    }

    // Same debug helper as HeroPill: `__replayPills()` in the console.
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
  }, [reduced, delay, spinDirection, visible]);

  return (
    <div
      ref={ref}
      className={className}
      // Hidden until the entrance starts (nothing flashes under a loader).
      style={{ ...style, opacity: 0 }}
    >
      {children}
    </div>
  );
}