"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";

import {
  entranceEase,
  reducedMotionTransition,
} from "@/components/landing/motion-config";

const promises = [
  {
    title: "Privacy Protected",
    description: "Sensitive information is handled with care.",
    image: "/community/feature.svg",
  },
  {
    title: "You’re in control",
    description: "Nothing moves forward without your consent.",
    image: "/community/feature.svg",
  },
  {
    title: "Trauma-informed",
    description: "Designed to support, not overwhelm.",
    image: "/community/feature.svg",
  },
  {
    title: "Human review",
    description: "Legal decisions remain with people.",
    image: "/community/feature.svg",
  },
] as const;

export function PromiseSection() {
  const shouldReduceMotion = useReducedMotion();
  const initial = shouldReduceMotion
    ? { opacity: 0.88 }
    : { opacity: 0, transform: "translate3d(0, 18px, 0)" };

  const transition = (delay = 0, duration = 0.56) =>
    shouldReduceMotion
      ? {
          ...reducedMotionTransition,
          delay: Math.min(delay * 0.18, 0.2),
        }
      : { delay, duration, ease: entranceEase };

  return (
    <section
      id="promise"
      aria-labelledby="promise-title"
      className="bg-card px-5 py-24 sm:px-8 sm:py-28 lg:px-12 lg:py-32"
    >
      <div className="mx-auto grid max-w-7xl gap-14 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1.45fr)] lg:gap-16">
        <motion.div
          className="flex flex-col justify-center lg:py-10"
          initial={initial}
          whileInView={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
          viewport={{ once: true, amount: 0.45 }}
          transition={transition()}
        >
          <p className="font-heading text-sm font-semibold tracking-[0.04em] text-brand-gold-ink uppercase sm:text-base">
            Our promise
          </p>
          <span
            aria-hidden="true"
            className="mt-2 h-0.5 w-[73px] bg-brand-gold-soft"
          />
          <h2
            id="promise-title"
            className="mt-7 text-balance font-heading text-4xl font-bold tracking-[-0.03em] text-brand-primary sm:text-5xl"
          >
            Built on trust
          </h2>
          <p className="mt-12 max-w-[310px] text-pretty text-base leading-[1.25] text-muted-foreground sm:text-lg">
            Every part of Justice Intake is designed to help survivors feel safe,
            informed, and in control.
          </p>
        </motion.div>

        <div className="grid border-border lg:grid-cols-2 lg:border-l">
          {promises.map((promise, index) => (
            <motion.article
              key={promise.title}
              className={
                index === 0
                  ? "pb-8 lg:px-16 lg:pb-9"
                  : index === 1
                    ? "border-t border-border py-8 lg:border-t-0 lg:border-l lg:px-16 lg:py-0"
                    : index === 2
                      ? "border-t border-border py-8 lg:px-16 lg:pt-9 lg:pb-0"
                      : "border-t border-border py-8 lg:border-l lg:px-16 lg:pt-9 lg:pb-0"
              }
              initial={initial}
              whileInView={{
                opacity: 1,
                transform: "translate3d(0, 0, 0)",
              }}
              viewport={{ once: true, amount: 0.25 }}
              transition={transition(0.18 + index * 0.1, 0.52)}
            >
              <div className="flex items-center gap-5">
                <Image
                  src={promise.image}
                  alt={`${promise.title} icon`}
                  width={201}
                  height={206}
                  unoptimized
                  className="size-[76px] shrink-0 object-contain sm:size-[82px]"
                />
                <div>
                  <h3 className="font-heading text-xl font-semibold tracking-[-0.02em] text-brand-primary sm:text-2xl">
                    {promise.title}
                  </h3>
                  <p className="mt-2 max-w-[205px] text-sm leading-[1.25] text-muted-foreground sm:text-base">
                    {promise.description}
                  </p>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
