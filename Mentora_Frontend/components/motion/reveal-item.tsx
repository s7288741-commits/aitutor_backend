"use client";

import { motion, type HTMLMotionProps } from "motion/react";
import { revealItem } from "./reveal";

/** Child of RevealGroup. Usable from server components. */
export function RevealItem(props: HTMLMotionProps<"div">) {
  return <motion.div variants={revealItem} {...props} />;
}
