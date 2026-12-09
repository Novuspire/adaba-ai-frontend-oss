"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";

import {
  entranceEase,
  reducedMotionTransition,
} from "@/components/landing/motion-config";
import { Card, CardContent } from "@/components/ui/card";

const audiences = [
  {
    title: "Survivors",
    description: "A safer place to document abuse and seek support.",
    image: "/community/landscape.svg",
    icon: "/community/feature.svg",
  },
  {
    title: "Legal teams",
    description: "Clearer case preparation and organized evidence.",
    image: "/community/landscape.svg",
    icon: "/community/feature.svg",
  },
  {
    title: "Partner WROs",
    description: "Better coordination for survivor-centered support.",
    image: "/community/landscape.svg",
    icon: "/community/feature.svg",
  },
] as const;

export function WhoItServesSection() {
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
      id="who-it-serves"
      aria-labelledby="who-it-serves-title"
      className="relative isolate overflow-hidden bg-brand-impact-surface px-5 py-24 sm:px-8 sm:py-28 lg:px-12 lg:py-32"
    >
      <div className="relative mx-auto max-w-7xl">
        <motion.div
          className="mx-auto flex max-w-4xl flex-col items-center"
          initial={initial}
          whileInView={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
          viewport={{ once: true, amount: 0.5 }}
          transition={transition()}
        >
          <p className="font-heading text-sm font-semibold tracking-[0.04em] text-brand-gold-ink uppercase sm:text-base">
            Made for impact
          </p>
          <span
            aria-hidden="true"
            className="mt-2 h-0.5 w-[73px] bg-brand-gold-soft"
          />
          <h2
            id="who-it-serves-title"
            className="mt-7 text-balance text-center font-heading text-4xl font-bold tracking-[-0.03em] text-brand-primary sm:text-5xl"
          >
            Who it serves
          </h2>
        </motion.div>

        <div className="relative mx-auto mt-12 grid max-w-[975px] gap-4 lg:grid-cols-3">
          {audiences.map((audience, index) => (
            <motion.article
              key={audience.title}
              className={index === 0 ? "relative mt-24 lg:mt-0" : "relative"}
              initial={initial}
              whileInView={{
                opacity: 1,
                transform: "translate3d(0, 0, 0)",
              }}
              viewport={{ once: true, amount: 0.2 }}
              transition={transition(0.18 + index * 0.08, 0.58)}
            >
              {index === 0 || index === 2 ? (
                <motion.div
                  aria-hidden="true"
                  className={
                    index === 0
                      ? "pointer-events-none absolute right-2 bottom-full z-0 w-[70px] sm:w-[82px] lg:hidden"
                      : "pointer-events-none absolute right-0 bottom-full z-0 hidden w-[94px] lg:block"
                  }
                  initial={
                    shouldReduceMotion
                      ? { opacity: 0.88 }
                      : {
                          opacity: 0,
                          transform: "translate3d(-8px, 12px, 0)",
                        }
                  }
                  whileInView={{
                    opacity: 1,
                    transform: "translate3d(0, 0, 0)",
                  }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={transition(0.38, 0.66)}
                >
                  <Image
                    src="/community/pattern.svg"
                    alt=""
                    width={329}
                    height={354}
                    unoptimized
                    className="h-auto w-full"
                  />
                </motion.div>
              ) : null}

              <Card className="relative z-10 h-full gap-0 overflow-hidden border border-border p-0 text-left ring-0">
                <div className="relative aspect-[807/654] overflow-hidden">
                  <Image
                    src={audience.image}
                    alt={`${audience.title} collaborating and receiving support`}
                    fill
                    sizes="(max-width: 1023px) 100vw, 315px"
                    className="object-cover"
                  />
                </div>
                <CardContent className="flex min-h-[142px] gap-4 px-4 py-5 sm:px-5">
                  <Image
                    src={audience.icon}
                    alt={`${audience.title} icon`}
                    width={198}
                    height={198}
                    unoptimized
                    className="size-[66px] shrink-0 object-contain sm:size-[76px]"
                  />
                  <div className="pt-1">
                    <h3 className="font-heading text-lg font-semibold tracking-[-0.02em] text-brand-primary sm:text-xl">
                      {audience.title}
                    </h3>
                    <span
                      aria-hidden="true"
                      className="mt-1.5 block h-0.5 w-7 bg-brand-gold-soft"
                    />
                    <p className="mt-2 max-w-[205px] text-sm leading-[1.25] text-muted-foreground sm:text-base">
                      {audience.description}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.article>
          ))}

          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute top-full left-4 mt-7 flex flex-col gap-3 lg:-left-8"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={transition(0.58, 0.38)}
          >
            <span className="block size-2 rounded-full bg-brand-gold-ink/70" />
            <span className="ml-7 block size-2 rounded-full bg-brand-gold-ink/70" />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
