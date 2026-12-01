'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';

/**
 * Full-screen preloader: dark radial backdrop, ambient background glow,
 * breathing ring + rotating light sweep, and the "AP" monogram.
 * No percentage, no loading text.
 *
 * Sequence (single orchestrated moment):
 *  1. Badge fades/scales in, ambient glow blooms behind it
 *  2. Ring breathes + a soft light arc orbits the badge
 *  3. After DURATION, whole loader scales up slightly and fades out
 *
 * Tweak colors via the CSS variables on the root wrapper.
 */

const DURATION = 2600; // ms before reveal
const EASE = [0.22, 1, 0.36, 1] as const; // smooth expo-out

export default function Loader({ onFinish }: { onFinish?: () => void }) {
  const [hidden, setHidden] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    const t = setTimeout(() => setHidden(true), DURATION);
    return () => clearTimeout(t);
  }, []);

  return (
    <AnimatePresence onExitComplete={() => onFinish?.()}>
      {!hidden && (
        <motion.div
          className="fixed inset-0 z-[999] flex items-center justify-center overflow-hidden bg-bg"
          style={
            {
              '--glow': 'rgba(255,255,255,0.18)',
              '--glow-soft': 'rgba(255,255,255,0.06)',
              '--badge-from': '#131313',
              '--badge-to': '#2C2C2C',
            } as React.CSSProperties
          }
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.9, ease: EASE }}
        >
          {/* ambient background glow (big, very soft, breathing) */}
          <motion.div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-1/2 h-[900px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              background:
                'radial-gradient(circle at center, var(--glow-soft) 0%, rgba(255,255,255,0.02) 35%, transparent 65%)',
              filter: 'blur(40px)',
            }}
            initial={{ opacity: 0, scale: 0.7 }}
            animate={
              reduce
                ? { opacity: 1, scale: 1 }
                : { opacity: [0, 1, 0.75, 1], scale: [0.7, 1, 1.08, 1] }
            }
            transition={{
              duration: 3.2,
              ease: 'easeInOut',
              repeat: reduce ? 0 : Infinity,
              times: [0, 0.35, 0.7, 1],
            }}
          />

          {/* faint background grid, matches rest of site */}
          <div
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(208,208,208,0.05) 0px, rgba(208,208,208,0.05) 1px, transparent 1px, transparent 220px),' +
                'repeating-linear-gradient(0deg, rgba(208,208,208,0.05) 0px, rgba(208,208,208,0.05) 1px, transparent 1px, transparent 220px)',
              maskImage:
                'radial-gradient(circle at center, #000 0%, transparent 70%)',
              WebkitMaskImage:
                'radial-gradient(circle at center, #000 0%, transparent 70%)',
            }}
          />

          {/* badge wrapper: smooth intro, then gentle breathing */}
          <motion.div
            className="relative flex h-[200px] w-[200px] items-center justify-center rounded-full"
            initial={{ opacity: 0, scale: 0.82, filter: 'blur(8px)' }}
            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
            transition={{ duration: 1.1, ease: EASE }}
          >
            <motion.div
              className="absolute inset-0 flex items-center justify-center rounded-full"
              animate={reduce ? undefined : { scale: [1, 1.035, 1] }}
              transition={{
                duration: 2.4,
                ease: 'easeInOut',
                repeat: Infinity,
                delay: 1.1,
              }}
            >
              {/* outer glow ring (pulses) */}
              <motion.span
                className="absolute inset-0 rounded-full"
                style={{ boxShadow: '0 0 70px 12px var(--glow)' }}
                animate={reduce ? undefined : { opacity: [0.45, 1, 0.45] }}
                transition={{ duration: 2.4, ease: 'easeInOut', repeat: Infinity }}
              />

              {/* orbiting light sweep */}
              {!reduce && (
                <motion.span
                  aria-hidden
                  className="absolute inset-[-2px] rounded-full"
                  style={{
                    background:
                      'conic-gradient(from 0deg, transparent 0deg, transparent 250deg, rgba(255,255,255,0.55) 320deg, transparent 360deg)',
                    WebkitMask:
                      'radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 1px))',
                    mask: 'radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 1px))',
                  }}
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2.8, ease: 'linear', repeat: Infinity }}
                />
              )}

              {/* inner dark badge */}
              <span
                className="relative flex h-[170px] w-[170px] items-center justify-center rounded-full border border-white/5"
                style={{
                  background:
                    'linear-gradient(180deg, var(--badge-from) 0%, var(--badge-to) 100%)',
                  boxShadow: 'inset 0 0 30px rgba(255,255,255,0.04)',
                }}
              >
                <motion.span
                  className="flex"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.9, delay: 0.35, ease: EASE }}
                >
                  {/* same 3D flip as the Vertex3D "V":
                      rotateY 0 -> 180 -> 360 -> 180 -> 0, 8s, ease-in-out, infinite */}
                  <motion.span
                    className="font-display text-[40px] italic tracking-tight text-white"
                    style={{ transformStyle: 'preserve-3d' }}
                    animate={reduce ? undefined : { rotateY: [0, 180, 360, 180, 0] }}
                    transition={{
                      duration: 8,
                      ease: 'easeInOut',
                      times: [0, 0.25, 0.5, 0.75, 1],
                      repeat: Infinity,
                    }}
                  >
                    AP
                  </motion.span>
                </motion.span>
              </span>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}