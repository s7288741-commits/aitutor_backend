"use client";

import { useEffect, useRef } from "react";
import { animate, useInView, useMotionValue, useReducedMotion, useTransform, motion } from "motion/react";
import { EASE } from "@/lib/motion";

/**
 * Counts a number up from 0 the first time it scrolls into view.
 * Screen readers get the final value once; the animated digits are hidden from them.
 */
export function CountUp({
  value,
  decimals = 0,
  signed = false,
  duration = 1.1,
  delay = 0,
  className,
}: {
  value: number;
  decimals?: number;
  /** Prefix positive values with "+". */
  signed?: boolean;
  duration?: number;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduced = useReducedMotion();
  const mv = useMotionValue(reduced ? value : 0);
  const text = useTransform(mv, (v) => format(v, decimals, signed));

  useEffect(() => {
    if (!inView) return;
    if (reduced) {
      mv.set(value);
      return;
    }
    const controls = animate(mv, value, { duration, delay, ease: EASE });
    return () => controls.stop();
  }, [inView, reduced, value, duration, delay, mv]);

  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{format(value, decimals, signed)}</span>
      <motion.span aria-hidden>{text}</motion.span>
    </span>
  );
}

function format(v: number, decimals: number, signed: boolean) {
  const n = Number(v.toFixed(decimals));
  const s = decimals > 0 ? Number(n.toFixed(decimals)).toString() : Math.round(n).toString();
  return signed && n > 0 ? `+${s}` : s;
}
