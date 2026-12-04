"use client";

import { motion } from "motion/react";
import { DURATION, EASE } from "@/lib/motion";

// Page transition: a quiet fade with an 8px rise on every route change.
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      className="flex flex-1 flex-col"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURATION.ui + 0.1, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}
