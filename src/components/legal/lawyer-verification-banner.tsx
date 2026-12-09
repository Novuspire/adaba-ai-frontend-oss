"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { WarningCircleIcon, ArrowRightIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";

export function LawyerVerificationBanner({
  status,
}: {
  status: "verified" | "unverified" | "unavailable";
}) {
  const pathname = usePathname();
  const reducedMotion = useReducedMotion();
  const unverified = status === "unverified";

  return (
    <AnimatePresence>
      {status !== "verified" ? (
        <motion.aside
          key="profile-verification"
          aria-labelledby="verification-banner-title"
          initial={{ opacity: 0.9, y: reducedMotion ? 0 : -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reducedMotion ? 0 : -4 }}
          transition={{
            duration: reducedMotion ? 0.1 : 0.22,
            ease: [0.23, 1, 0.32, 1],
          }}
          className="mx-5 mt-5 flex flex-col gap-4 rounded-xl border border-brand-gold-soft bg-brand-warm-surface p-4 sm:mx-8 sm:flex-row sm:items-center sm:gap-5 sm:p-5"
        >
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <WarningCircleIcon
              aria-hidden="true"
              className="mt-0.5 size-6 shrink-0 text-brand-gold-ink"
            />
            <div className="min-w-0">
              <h2
                id="verification-banner-title"
                className="font-heading text-base font-semibold text-foreground"
              >
                {unverified
                  ? "Your lawyer profile is unverified"
                  : "Your profile status could not be checked"}
              </h2>
              <p className="mt-1 max-w-prose text-sm leading-6 text-foreground">
                {unverified
                  ? "Complete your professional profile to become verified. Your organization can assign you cases only after your profile is verified."
                  : "Open your profile to check your verification status and eligibility for case assignments."}
              </p>
            </div>
          </div>
          <Button
            render={
              <Link
                href={
                  pathname === "/legal/profile"
                    ? "#lawyer-profile-form"
                    : "/legal/profile"
                }
              />
            }
            nativeButton={false}
            className="min-h-11 w-full sm:w-auto"
          >
            {unverified ? "Complete profile" : "View profile"}
            <ArrowRightIcon aria-hidden="true" />
          </Button>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}
