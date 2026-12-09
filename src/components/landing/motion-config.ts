export const entranceEase = [0.23, 1, 0.32, 1] as const;

export const landingEntrance = {
  background: 0,
  navbar: 0.14,
  headline: 0.34,
  accent: 0.46,
  copy: 0.54,
  primaryAction: 0.7,
  secondaryAction: 0.77,
} as const;

export const reducedMotionTransition = {
  duration: 0.2,
  ease: entranceEase,
} as const;
