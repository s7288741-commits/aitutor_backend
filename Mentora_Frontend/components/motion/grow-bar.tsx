"use client";

import { motion } from "motion/react";
import { EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Hairline meter whose fill grows from the left when it scrolls into view. */
export function GrowBar({
  value,
  delay = 0,
  className,
  fillClassName = "bg-champagne",
}: {
  /** 0 – 1 */
  value: number;
  delay?: number;
  className?: string;
  fillClassName?: string;
}) {
  return (
    <span aria-hidden className={cn("block h-px overflow-hidden bg-stone/60", className)}>
      <motion.span
        className={cn("block h-full origin-left", fillClassName)}
        style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }}
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, amount: 1 }}
        transition={{ duration: 1, ease: EASE, delay }}
      />
    </span>
  );
}
