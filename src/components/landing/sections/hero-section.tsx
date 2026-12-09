"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";

import { Button } from "@/components/ui/button";
import {
  entranceEase,
  landingEntrance,
  reducedMotionTransition,
} from "@/components/landing/motion-config";

const heroImagePath = "/community/landscape.svg";

export function HeroSection() {
  const shouldReduceMotion = useReducedMotion();

  const entranceInitial = (transform: string) =>
    shouldReduceMotion ? { opacity: 0.88 } : { opacity: 0, transform };

  const entranceTransition = (delay: number, duration: number) =>
    shouldReduceMotion
      ? reducedMotionTransition
      : { delay, duration, ease: entranceEase };

  return (
    <section className="relative isolate min-h-[100svh] overflow-hidden bg-background">
      <motion.div
        className="absolute inset-0 -z-20"
        aria-hidden="true"
        initial={
          shouldReduceMotion
            ? { opacity: 0.88 }
            : { opacity: 0, transform: "scale(1.035)" }
        }
        animate={{ opacity: 1, transform: "scale(1)" }}
        transition={entranceTransition(landingEntrance.background, 0.8)}
      >
        <Image
          src={heroImagePath}
          alt="Abstract blue and gold waves surrounding a speech and audio illustration"
          fill
          preload
          sizes="100vw"
          className="object-cover object-[62%_center] opacity-35 sm:object-center sm:opacity-65 lg:opacity-100"
        />
      </motion.div>
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,var(--background)_0%,color-mix(in_srgb,var(--background)_96%,transparent)_46%,transparent_72%)] sm:hidden"
      />

      <div className="mx-auto flex min-h-[100svh] max-w-7xl items-center px-5 py-16 sm:px-8 sm:py-20 lg:px-12">
        <div className="max-w-[590px] pb-8 sm:pb-12">
          <motion.h1
            className="text-balance font-heading text-[2.75rem] leading-[1.12] font-bold tracking-[-0.035em] text-brand-primary sm:text-6xl lg:text-[4rem] lg:leading-[1.28]"
            initial={entranceInitial("translate3d(0, 18px, 0)")}
            animate={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
            transition={entranceTransition(landingEntrance.headline, 0.62)}
          >
            Justice starts
            <br />
            with being <span className="text-brand-gold-ink">heard.</span>
          </motion.h1>

          <motion.div
            className="mt-5 h-1 w-20 origin-left bg-brand-gold-soft sm:mt-6"
            aria-hidden="true"
            initial={
              shouldReduceMotion
                ? { opacity: 0.88 }
                : { opacity: 0, transform: "scaleX(0.35)" }
            }
            animate={{ opacity: 1, transform: "scaleX(1)" }}
            transition={entranceTransition(landingEntrance.accent, 0.48)}
          />

          <motion.p
            className="mt-5 max-w-[570px] text-pretty text-lg leading-7 text-brand-primary-dark sm:text-xl sm:leading-8 lg:text-2xl lg:leading-[1.25]"
            initial={entranceInitial("translate3d(0, 14px, 0)")}
            animate={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
            transition={entranceTransition(landingEntrance.copy, 0.56)}
          >
            Share what happened in your own words, at your own pace. Justice Intake helps
            you preserve your evidence and prepare for legal support — only when
            you&apos;re ready.
          </motion.p>

          <div className="mt-9 flex flex-col items-stretch gap-3 sm:mt-10 sm:flex-row sm:items-center">
            <motion.div
              initial={entranceInitial("translate3d(0, 12px, 0)")}
              animate={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
              transition={entranceTransition(
                landingEntrance.primaryAction,
                0.44,
              )}
            >
              <Button
                render={<Link href="/report" prefetch={false} />}
                nativeButton={false}
                size="lg"
                className="w-full sm:w-auto"
              >
                Tell Us What Happened
              </Button>
            </motion.div>
            <motion.div
              initial={entranceInitial("translate3d(0, 12px, 0)")}
              animate={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
              transition={entranceTransition(
                landingEntrance.secondaryAction,
                0.44,
              )}
            >
              <Button
                render={<a href="#how-it-works" />}
                nativeButton={false}
                variant="outline"
                size="lg"
                className="w-full sm:w-auto"
              >
                Learn How It Works
              </Button>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
