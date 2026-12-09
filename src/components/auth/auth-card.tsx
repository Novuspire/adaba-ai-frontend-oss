"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

export const AUTH_CARD_EASE = [0.77, 0, 0.175, 1] as const;
export const AUTH_CARD_DURATION = 0.5;

type AuthCardProps = {
  children: ReactNode;
  height: number | null;
};

export function AuthCard({ children, height }: AuthCardProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.section
      initial={false}
      animate={height === null ? undefined : { height }}
      transition={{
        height: shouldReduceMotion
          ? { duration: 0 }
          : { duration: AUTH_CARD_DURATION, ease: AUTH_CARD_EASE },
      }}
      className="mx-auto grid w-full max-w-[868px] overflow-hidden rounded-xl bg-card shadow-[0_16px_42px_-18px_rgb(18_61_89_/_0.3)] lg:min-h-[520px] lg:grid-cols-[1.08fr_1fr]"
    >
      {children}
    </motion.section>
  );
}
