export const organisationMotionEase = [0.23, 1, 0.32, 1] as const;

export type OrganisationEntranceDirection = "content" | "sidebar" | "header";

const entranceTransforms: Record<OrganisationEntranceDirection, string> = {
  content: "translate3d(0, 10px, 0)",
  sidebar: "translate3d(-8px, 0, 0)",
  header: "translate3d(0, -6px, 0)",
};

export function organisationEntrance(
  direction: OrganisationEntranceDirection,
  delay: number,
  reducedMotion: boolean | null,
) {
  const reduce = reducedMotion === true;

  return {
    initial: reduce
      ? { opacity: 0.72 }
      : { opacity: 0.01, transform: entranceTransforms[direction] },
    animate: { opacity: 1, transform: "translate3d(0, 0, 0)" },
    transition: {
      delay: reduce ? 0 : delay,
      duration: reduce ? 0.16 : 0.24,
      ease: organisationMotionEase,
    },
  };
}
