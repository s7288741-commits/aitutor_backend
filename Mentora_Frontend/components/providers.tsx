"use client";

import { MotionConfig } from "motion/react";
import { DURATION, EASE } from "@/lib/motion";

// reducedMotion="user": with the OS reduced-motion setting on, transforms are
// skipped and only opacity changes remain.
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: DURATION.ui, ease: EASE }}
    >
      {children}
    </MotionConfig>
  );
}
