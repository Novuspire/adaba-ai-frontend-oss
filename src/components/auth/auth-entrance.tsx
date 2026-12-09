"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

type AuthEntranceProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  initialTransform?: string;
};

const AUTH_ENTRANCE_EASE = [0.23, 1, 0.32, 1] as const;

export function AuthEntrance({
  children,
  className,
  delay = 0,
  duration = 0.4,
  initialTransform = "translate3d(0, 12px, 0)",
}: AuthEntranceProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={
        shouldReduceMotion
          ? { opacity: 0.88 }
          : { opacity: 0, transform: initialTransform }
      }
      animate={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
      transition={
        shouldReduceMotion
          ? { duration: 0.2, ease: AUTH_ENTRANCE_EASE }
          : { delay, duration, ease: AUTH_ENTRANCE_EASE }
      }
    >
      {children}
    </motion.div>
  );
}
