"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";

import {
  entranceEase,
  reducedMotionTransition,
} from "@/components/landing/motion-config";
import { Button } from "@/components/ui/button";

const backgroundImagePath = "/community/pattern.svg";

export function PreFooterCtaSection() {
  const shouldReduceMotion = useReducedMotion();
  const initial = shouldReduceMotion
    ? { opacity: 0.88 }
    : { opacity: 0, transform: "translate3d(0, 16px, 0)" };

  const transition = (delay = 0, duration = 0.52) =>
    shouldReduceMotion
      ? {
          ...reducedMotionTransition,
          delay: Math.min(delay * 0.18, 0.2),
        }
      : { delay, duration, ease: entranceEase };

  return (
    <section
      id="support"
      aria-labelledby="support-cta-title"
      className="bg-card px-5 py-20 sm:px-8 sm:py-24 lg:px-12 lg:py-28"
    >
      <div className="mx-auto max-w-[946px]">
        <motion.div
          className="relative isolate flex min-h-[315px] overflow-hidden rounded-xl px-6 py-12 sm:px-12 sm:py-14 lg:px-20"
          initial={
            shouldReduceMotion
              ? { opacity: 0.88 }
              : { opacity: 0, transform: "scale(0.985)" }
          }
          whileInView={{ opacity: 1, transform: "scale(1)" }}
          viewport={{ once: true, amount: 0.45 }}
          transition={transition(0, 0.66)}
        >
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 -z-10"
            initial={
              shouldReduceMotion
                ? { opacity: 0.9 }
                : { opacity: 0, transform: "scale(1.025)" }
            }
            whileInView={{ opacity: 1, transform: "scale(1)" }}
            viewport={{ once: true, amount: 0.45 }}
            transition={transition(0.08, 0.7)}
          >
            <Image
              src={backgroundImagePath}
              alt="Soft blue and warm gold waves with a delicate botanical illustration"
              fill
              loading="eager"
              sizes="(max-width: 1024px) calc(100vw - 4rem), 946px"
              unoptimized
              className="object-cover"
            />
          </motion.div>

          <div className="mx-auto flex max-w-[610px] flex-col items-center justify-center text-center">
            <motion.h2
              id="support-cta-title"
              className="text-balance font-heading text-4xl leading-tight font-bold tracking-[-0.03em] text-brand-primary sm:text-5xl"
              initial={initial}
              whileInView={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
              viewport={{ once: true, amount: 0.45 }}
              transition={transition(0.22, 0.54)}
            >
              You are not alone.
            </motion.h2>
            <motion.p
              className="mt-2.5 text-pretty text-base leading-6 text-muted-foreground sm:text-lg"
              initial={initial}
              whileInView={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
              viewport={{ once: true, amount: 0.45 }}
              transition={transition(0.32, 0.5)}
            >
              Help is here, and nothing proceeds without your consent.
            </motion.p>
            <motion.div
              className="mt-7"
              initial={initial}
              whileInView={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
              viewport={{ once: true, amount: 0.45 }}
              transition={transition(0.42, 0.46)}
            >
              <Button
                render={<Link href="/support" />}
                nativeButton={false}
                size="lg"
              >
                Get Support Now
                <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
              </Button>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
