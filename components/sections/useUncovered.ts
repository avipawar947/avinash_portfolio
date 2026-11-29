"use client";

import { type RefObject, useEffect, useState } from "react";

/**
 * True once the hero section is actually visible to the person: on screen and
 * not hidden under a loader / intro overlay.
 *
 * Escape hatches:
 *  - `window.dispatchEvent(new Event("hero:ready"))` marks it ready at once.
 *  - After `maxWaitMs` it gives up waiting and becomes ready anyway.
 */
export function useUncovered(
  ref: RefObject<HTMLElement | null>,
  { stableMs = 150, maxWaitMs = 12000 } = {},
): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let raf = 0;
    let clearSince = 0;
    const startedAt = performance.now();
    const done = () => setReady(true);

    const check = (now: number) => {
      const el = ref.current;
      const section = (el?.closest("section") ?? el) as HTMLElement | null;

      if (section) {
        const r = section.getBoundingClientRect();
        const onScreen = r.bottom > 0 && r.top < window.innerHeight;
        if (onScreen) {
          const x = window.innerWidth / 2;
          const y = Math.min(
            Math.max(window.innerHeight / 2, r.top + 1),
            r.bottom - 1,
          );
          const topEl = document.elementFromPoint(x, y);
          const covered = !topEl || !section.contains(topEl);
          if (covered) {
            clearSince = 0;
          } else {
            if (!clearSince) clearSince = now;
            if (now - clearSince >= stableMs) return done();
          }
        } else {
          clearSince = 0;
        }
      }

      if (now - startedAt > maxWaitMs) return done();
      raf = requestAnimationFrame(check);
    };

    raf = requestAnimationFrame(check);
    window.addEventListener("hero:ready", done, { once: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("hero:ready", done);
    };
  }, [ref, stableMs, maxWaitMs]);

  return ready;
}