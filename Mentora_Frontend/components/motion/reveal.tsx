"use client";

import { motion, type HTMLMotionProps } from "motion/react";
import { DURATION, EASE, RISE, STAGGER } from "@/lib/motion";
import { cn } from "@/lib/utils";

type RevealProps = HTMLMotionProps<"div"> & {
  delay?: number;
  /** Rise distance in px. */
  y?: number;
};

/** Fade-and-rise entrance, played once when the element enters the viewport. */
export function Reveal({
  delay = 0,
  y = RISE.small,
  children,
  ...props
}: RevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: DURATION.reveal, ease: EASE, delay }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

type RevealLinesProps = {
  /** One entry per line; controls the deliberate line breaks. */
  lines: React.ReactNode[];
  as?: "h1" | "h2" | "p";
  className?: string;
  lineClassName?: string;
  delay?: number;
};

/** Headline reveal: each line rises out of a mask, staggered. */
export function RevealLines({
  lines,
  as: Tag = "h1",
  className,
  lineClassName,
  delay = 0,
}: RevealLinesProps) {
  return (
    <Tag className={className}>
      {lines.map((line, i) => (
        <span
          key={i}
          className="block overflow-hidden pb-[0.08em] -mb-[0.08em]"
        >
          <motion.span
            className={cn("block", lineClassName)}
            initial={{ y: "105%", opacity: 0 }}
            animate={{ y: "0%", opacity: 1 }}
            transition={{
              duration: DURATION.reveal + 0.1,
              ease: EASE,
              delay: delay + i * STAGGER * 1.4,
            }}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

/** Staggers direct children that use `revealItem` variants. */
export function RevealGroup({
  delay = 0,
  children,
  ...props
}: HTMLMotionProps<"div"> & { delay?: number }) {
  return (
    <motion.div
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.2 }}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: STAGGER, delayChildren: delay } },
      }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export const revealItem = {
  hidden: { opacity: 0, y: RISE.small },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATION.reveal, ease: EASE },
  },
};
