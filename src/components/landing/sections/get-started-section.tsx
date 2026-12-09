"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";

import {
  entranceEase,
  reducedMotionTransition,
} from "@/components/landing/motion-config";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const pathways = [
  {
    title: "Tell your story",
    description: "Share what happened in a private and guided space.",
    image: "/community/feature.svg",
    href: "/report",
  },
  {
    title: "Understand your rights",
    description: "See how your experience may connect to legal support.",
    image: "/community/feature.svg",
    href: "/#rights",
  },
  {
    title: "Find support",
    description: "Connect with trusted legal and partner organizations.",
    image: "/community/feature.svg",
    href: "/#support",
  },
] as const;

export function GetStartedSection() {
  const shouldReduceMotion = useReducedMotion();
  const initialTransform = shouldReduceMotion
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
      id="get-started"
      aria-labelledby="get-started-title"
      className="relative isolate overflow-hidden bg-background px-5 py-24 sm:px-8 sm:py-28 lg:px-12 lg:py-32"
    >
      <div className="relative mx-auto max-w-7xl">
        <motion.div
          className="mx-auto flex max-w-4xl flex-col items-center"
          initial={initialTransform}
          whileInView={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
          viewport={{ once: true, amount: 0.55 }}
          transition={transition()}
        >
          <p className="font-heading text-sm font-semibold tracking-[0.04em] text-brand-gold-ink uppercase sm:text-base">
            Get started
          </p>
          <span
            aria-hidden="true"
            className="mt-2 h-0.5 w-16 bg-brand-gold-soft"
          />
          <h2
            id="get-started-title"
            className="mt-7 text-balance text-center font-heading text-3xl font-bold tracking-[-0.03em] text-brand-primary sm:text-4xl lg:text-[2.6rem]"
          >
            Choose how to begin
          </h2>
        </motion.div>

        <div className="relative mx-auto mt-7 max-w-[805px] sm:mt-8">
          <div className="grid gap-4 md:grid-cols-3">
            {pathways.map((pathway, index) => (
              <motion.div
                key={pathway.title}
                initial={initialTransform}
                whileInView={{
                  opacity: 1,
                  transform: "translate3d(0, 0, 0)",
                }}
                viewport={{ once: true, amount: 0.25 }}
                transition={transition(index * 0.07, 0.58)}
                className="h-full"
              >
                <Link
                  href={pathway.href}
                  aria-label={`${pathway.title}: ${pathway.description}`}
                  className="group block h-full rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
                >
                  <Card className="relative h-full min-h-[270px] gap-0 border border-border py-7 text-center ring-0 transition-[border-color,box-shadow] duration-200 group-hover:border-brand-interactive group-hover:shadow-card">
                    {index === 0 ? (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-0 left-0 z-0 block w-[152px]"
                      >
                        <Image
                          src="/community/pattern.svg"
                          alt=""
                          width={331}
                          height={234}
                          unoptimized
                          className="h-auto w-full"
                        />
                      </span>
                    ) : null}
                    <motion.div
                      className="relative z-10"
                      initial={
                        shouldReduceMotion
                          ? { opacity: 0.88 }
                          : {
                              opacity: 0,
                              transform: "translate3d(0, 10px, 0)",
                            }
                      }
                      whileInView={{
                        opacity: 1,
                        transform: "translate3d(0, 0, 0)",
                      }}
                      viewport={{ once: true, amount: 0.25 }}
                      transition={transition(0.72 + index * 0.1, 0.48)}
                    >
                      <CardHeader className="place-items-center gap-0 px-6">
                        <Image
                          src={pathway.image}
                          alt={`${pathway.title} illustration`}
                          width={226}
                          height={228}
                          unoptimized
                          className="size-[92px] object-contain"
                        />
                        <CardTitle className="mt-2 text-lg font-semibold text-brand-primary">
                          {pathway.title}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="px-6 pt-1">
                        <CardDescription className="text-[0.9375rem] leading-[1.25] text-muted-foreground">
                          {pathway.description}
                        </CardDescription>
                      </CardContent>
                    </motion.div>
                    <CardFooter className="relative z-10 mt-auto justify-end border-0 bg-transparent px-4 pt-3 pb-4 text-brand-gold-ink">
                      <motion.span
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        viewport={{ once: true, amount: 0.25 }}
                        transition={transition(1.12 + index * 0.04, 0.3)}
                      >
                        <ArrowRightIcon aria-hidden="true" />
                      </motion.span>
                    </CardFooter>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </div>

          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-full -z-10 ml-[-2px] hidden w-[52px] lg:block"
            initial={
              shouldReduceMotion
                ? { opacity: 0.88 }
                : { opacity: 0, transform: "translate3d(-12px, 12px, 0)" }
            }
            whileInView={{
              opacity: 1,
              transform: "translate3d(0, 0, 0)",
            }}
            viewport={{ once: true, amount: 0.2 }}
            transition={transition(0.26, 0.7)}
          >
            <Image
              src="/community/pattern.svg"
              alt=""
              width={144}
              height={661}
              unoptimized
              className="h-auto w-full"
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
