"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useUncovered } from "./useUncovered";

/**
 * Ghost word that rolls between several words ("PRODUCT" <-> "UI / UX").
 *
 * Same look as GhostWord in Hero.tsx (100px SF Pro Bold, +2 tracking, 20%
 * opacity), but the word sits in a fixed-size box that clips only vertically.
 * On every tick the old word slides up and out while the new one slides up from
 * below, so mid transition both are half visible, one under the other.
 *
 * Words are right-aligned: the right edge stays glued to the portrait, which
 * matches the reference video (the shorter "UI / UX" hugs the character).
 */
export default function RollingGhostWord({
  words,
  centerX,
  widthPx,
  holdMs = 3500,
  rollSeconds = 1.1,
}: {
  /** Words to cycle. `shiftLeft` nudges that word away from the portrait
   *  (Figma px), e.g. { text: "UI/UX", shiftLeft: 50 }. */
  words: Array<
    string | { text: string; shiftLeft?: number; align?: "center" | "end" }
  >;
  centerX: number;
  widthPx: number;
  holdMs?: number;
  rollSeconds?: number;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  // Do not start cycling while a loader still covers the hero.
  const visible = useUncovered(ref);
  const items = words
    .map((w) => (typeof w === "string" ? { text: w, shiftLeft: 0, align: "end" as const } : { shiftLeft: 0, align: "end" as const, ...w }))
    .filter((w) => w.text);
  const list = items.filter((w, i) => items.findIndex((x) => x.text === w.text) === i);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reduced || !visible || list.length < 2) return;
    const id = setInterval(
      () => setIndex((i) => (i + 1) % list.length),
      holdMs,
    );
    return () => clearInterval(id);
  }, [reduced, visible, list.length, holdMs]);

  if (list.length === 0) return null;
  const current = list[index % list.length];

  return (
    <span
      ref={ref}
      aria-hidden="true"
      className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 font-display font-bold whitespace-nowrap opacity-20"
      style={{
        left: `calc(${centerX} * var(--fig))`,
        marginTop: "calc(126 * var(--fig))",
        width: `calc(${widthPx} * var(--fig))`,
        height: "calc(106 * var(--fig))",
        fontSize: "calc(100 * var(--fig))",
        letterSpacing: "calc(2 * var(--fig))",
        color: "var(--color-text-ghost)",
        // Clip the roll vertically, but let wider fallback fonts bleed sideways
        // so the last letter of "PRODUCT" is never cut off.
        clipPath: "inset(0 -100px)",
      }}
    >
      <AnimatePresence initial={false}>
        <motion.span
          key={current.text}
          className={`absolute inset-0 flex items-center ${current.align === "center" ? "justify-center" : "justify-end"}`}
          style={{ paddingRight: `calc(${current.shiftLeft} * var(--fig))` }}
          initial={{ y: "100%" }}
          animate={{ y: "0%" }}
          exit={{ y: "-100%" }}
          transition={{ duration: rollSeconds, ease: [0.65, 0, 0.35, 1] }}
        >
          {current.text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}