"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";

import {
  entranceEase,
  reducedMotionTransition,
} from "@/components/landing/motion-config";
import { Card, CardContent } from "@/components/ui/card";

const steps = [
  {
    title: "Share",
    description: "Tell us what happened in your own words.",
    image: "/community/feature.svg",
    cropTrailingEdge: true,
  },
  {
    title: "Preserve evidence",
    description: "Upload screenshots, links, or files securely.",
    image: "/community/feature.svg",
    cropTrailingEdge: true,
  },
  {
    title: "Review and triage",
    description: "Justice Intake helps organize the case for review.",
    image: "/community/feature.svg",
    cropTrailingEdge: true,
  },
  {
    title: "Get support",
    description: "Authorized legal teams review the next steps.",
    image: "/community/feature.svg",
    cropTrailingEdge: false,
  },
] as const;

export function HowItWorksSection() {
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
      id="how-it-works"
      aria-labelledby="how-it-works-title"
      className="bg-card px-5 py-24 sm:px-8 sm:py-28 lg:px-12 lg:py-32"
    >
      <div className="mx-auto max-w-7xl">
        <motion.div
          className="mx-auto flex max-w-4xl flex-col items-center"
          initial={initial}
          whileInView={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
          viewport={{ once: true, amount: 0.5 }}
          transition={transition()}
        >
          <p className="font-heading text-sm font-semibold tracking-[0.04em] text-brand-gold-ink uppercase sm:text-base">
            The process
          </p>
          <span
            aria-hidden="true"
            className="mt-2 h-0.5 w-[73px] bg-brand-gold-soft"
          />
          <h2
            id="how-it-works-title"
            className="mt-7 text-balance text-center font-heading text-4xl font-bold tracking-[-0.03em] text-brand-primary sm:text-5xl"
          >
            How it works
          </h2>
        </motion.div>

        <div className="mx-auto mt-12 grid max-w-[1135px] gap-4 md:grid-cols-2 xl:grid-cols-4">
          {steps.map((step, index) => (
            <motion.article
              key={step.title}
              initial={initial}
              whileInView={{
                opacity: 1,
                transform: "translate3d(0, 0, 0)",
              }}
              viewport={{ once: true, amount: 0.2 }}
              transition={transition(0.18 + index * 0.08, 0.56)}
            >
              <Card className="relative h-full min-h-[285px] gap-0 border border-border p-0 text-center ring-0">
                <span className="absolute top-5 left-5 flex size-10 items-center justify-center rounded-full bg-brand-blue-surface font-mono text-sm text-foreground">
                  {index + 1}
                </span>
                <CardContent className="flex h-full flex-col items-center px-5 pt-16 pb-8">
                  <div
                    className={
                      step.cropTrailingEdge
                        ? "overflow-hidden [clip-path:inset(0_1px_0_0)]"
                        : undefined
                    }
                  >
                    <Image
                      src={step.image}
                      alt={`${step.title} process illustration`}
                      width={171}
                      height={149}
                      loading={step.image === "/community/feature.svg" ? "eager" : "lazy"}
                      unoptimized
                      className="h-[76px] w-auto object-contain"
                    />
                  </div>
                  <h3 className="mt-5 font-heading text-lg font-semibold tracking-[-0.02em] text-brand-primary sm:text-xl">
                    {step.title}
                  </h3>
                  <p className="mt-2 max-w-[225px] text-sm leading-[1.25] text-muted-foreground sm:text-base">
                    {step.description}
                  </p>
                </CardContent>
              </Card>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
