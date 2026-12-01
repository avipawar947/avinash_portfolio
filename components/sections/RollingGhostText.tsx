"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useUncovered } from "./useUncovered";

/**
 * Rolling ghost word for the mobile / tablet layout.
 *
 * Unlike RollingGhostWord (desktop, absolutely sized box), this keeps the
 * element you already position with CSS: it renders ONE <span> with your
 * className (e.g. "hero-m-ghost hero-m-ghost--product") and rolls the text
 * inside it. The current word stays in normal flow, so your own text-align /
 * font / line-height rules still apply. The leaving word is popped out of
 * flow (popLayout) and slides up while the new one slides in from below.
 *
 * `shiftLeft` (in --hero-u units, same unit as the rest of the mobile layout)
 * nudges a single word to the left, e.g. to keep a wider "PRODUCT" clear of
 * the portrait.
 */
export default function RollingGhostText({
  words,
  className,
  holdMs = 3500,
  rollSeconds = 1.1,
}: {
  words: Array<string | { text: string; shiftLeft?: number }>;
  className?: string;
  holdMs?: number;
  rollSeconds?: number;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const visible = useUncovered(ref);
  const [index, setIndex] = useState(0);

  const items = words
    .map((w) =>
      typeof w === "string" ? { text: w, shiftLeft: 0 } : { shiftLeft: 0, ...w },
    )
    .filter((w) => w.text);
  const list = items.filter(
    (w, i) => items.findIndex((x) => x.text === w.text) === i,
  );

  useEffect(() => {
    if (reduced || !visible || list.length < 2) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % list.length), holdMs);
    return () => clearInterval(id);
  }, [reduced, visible, list.length, holdMs]);

  if (list.length === 0) return null;
  const current = list[index % list.length];

  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={className}
      style={{
        // Clip the roll vertically, but let wider fallback fonts bleed sideways
        // so the last letter of "PRODUCT" is never cut off.
        clipPath: "inset(0 -100px)",
      }}
    >
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={current.text}
          style={{
            display: "block",
            x: current.shiftLeft
              ? `calc(${-current.shiftLeft} * var(--hero-u))`
              : 0,
          }}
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