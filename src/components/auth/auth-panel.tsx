"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { usePathname } from "next/navigation";
import { memo, useEffect, useRef, useState } from "react";

import {
  AUTH_CARD_DURATION,
  AUTH_CARD_EASE,
  AuthCard,
} from "@/components/auth/auth-card";
import { AuthEntrance } from "@/components/auth/auth-entrance";
import { LoginForm } from "@/components/auth/login-form";
import { RegisterForm } from "@/components/auth/register-form";
import type { AuthTab } from "@/components/auth/auth-types";

type AuthPanelProps = {
  initialTab: AuthTab;
  redirectTo?: string;
  audience?: "survivor" | "organisation";
};

const AUTH_CROSSFADE_EASE = [0.23, 1, 0.32, 1] as const;
const ORGANISATION_AUTH_IMAGE_SRC = "/community/landscape.svg";

type AuthVisualPanelProps = {
  height: number | null;
  reduceMotion: boolean | null;
  audience: "survivor" | "organisation";
};

const AuthVisualPanel = memo(function AuthVisualPanel({
  height,
  reduceMotion,
  audience,
}: AuthVisualPanelProps) {
  return (
    <motion.div
      initial={false}
      animate={height === null ? undefined : { height }}
      transition={{
        height: reduceMotion
          ? { duration: 0 }
          : { duration: AUTH_CARD_DURATION, ease: AUTH_CARD_EASE },
      }}
      className="relative hidden min-h-[520px] overflow-hidden bg-brand-blue-surface lg:block"
    >
      <AuthEntrance
        className="absolute inset-0"
        delay={0.04}
        duration={0.56}
        initialTransform="scale(1.025)"
      >
        <Image
          src={audience === "organisation" ? ORGANISATION_AUTH_IMAGE_SRC : "/community/landscape.svg"}
          alt=""
          fill
          preload
          sizes="434px"
          className="object-cover object-center"
        />
      </AuthEntrance>
      <AuthEntrance
        className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[rgb(234_241_245_/_0.96)] via-[rgb(234_241_245_/_0.72)] to-transparent px-8 pb-8 pt-24"
        delay={1.08}
        duration={1.8}
        initialTransform="translate3d(0, 18px, 0)"
      >
        <p className="font-heading text-[1.35rem] font-semibold tracking-[-0.025em] text-brand-primary">
          {audience === "organisation" ? "Make every case count." : "Your story matters."}
        </p>
        <p className="mt-1 max-w-[34ch] text-xs leading-[1.35] text-brand-primary-dark/80">
          {audience === "organisation"
            ? "A dedicated space for the organization teams to coordinate support and review cases."
            : "Share at your own pace. Your information is private, secure, and always in your control."}
        </p>
      </AuthEntrance>
    </motion.div>
  );
});

export function AuthPanel({ initialTab, redirectTo, audience = "survivor" }: AuthPanelProps) {
  const pathname = usePathname();
  const shouldReduceMotion = useReducedMotion();
  const [displayedTab, setDisplayedTab] = useState<AuthTab>(initialTab);
  const [pendingTab, setPendingTab] = useState<AuthTab | null>(null);
  const [cardHeight, setCardHeight] = useState<number | null>(null);
  const formCellRef = useRef<HTMLDivElement>(null);
  const formContentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const formCell = formCellRef.current;
    const formContent = formContentRef.current;
    if (!formCell || !formContent) return;

    const measureCard = () => {
      const cellStyles = window.getComputedStyle(formCell);
      const verticalPadding =
        Number.parseFloat(cellStyles.paddingTop) +
        Number.parseFloat(cellStyles.paddingBottom);
      const desktopMinimum = window.matchMedia("(min-width: 1024px)").matches
        ? 520
        : 0;
      const nextHeight = Math.max(
        desktopMinimum,
        Math.ceil(formContent.scrollHeight + verticalPadding),
      );

      setCardHeight((currentHeight) =>
        currentHeight !== null && Math.abs(currentHeight - nextHeight) < 1
          ? currentHeight
          : nextHeight,
      );
    };

    const resizeObserver = new ResizeObserver(measureCard);
    resizeObserver.observe(formContent);
    window.addEventListener("resize", measureCard);
    measureCard();

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", measureCard);
    };
  }, []);

  useEffect(() => {
    const handleHistoryChange = () => {
      const params = new URLSearchParams(window.location.search);
      const nextTab: AuthTab =
        params.get("tab") === "register" ? "register" : "login";

      if (nextTab !== displayedTab) setPendingTab(nextTab);
    };

    window.addEventListener("popstate", handleHistoryChange);
    return () => window.removeEventListener("popstate", handleHistoryChange);
  }, [displayedTab]);

  const selectTab = (tab: AuthTab) => {
    if (tab === displayedTab || pendingTab) return;

    const params = new URLSearchParams(window.location.search);
    if (tab === "register") params.set("tab", "register");
    else params.delete("tab");

    const query = params.toString();
    window.history.pushState(null, "", query ? `${pathname}?${query}` : pathname);
    setPendingTab(tab);
  };

  const form = (
    <motion.div
      ref={formContentRef}
      id={`${displayedTab}-panel`}
      role={audience === "survivor" ? "tabpanel" : undefined}
      aria-labelledby={audience === "survivor" ? `${displayedTab}-tab` : undefined}
      className="w-full"
      initial={false}
      animate={
        pendingTab
          ? {
              opacity: 0,
              transform: shouldReduceMotion
                ? "translate3d(0, 0, 0)"
                : "translate3d(0, -4px, 0)",
            }
          : { opacity: 1, transform: "translate3d(0, 0, 0)" }
      }
      transition={{
        duration: shouldReduceMotion ? 0.12 : 0.18,
        ease: AUTH_CROSSFADE_EASE,
      }}
      onAnimationComplete={() => {
        if (!pendingTab) return;
        setDisplayedTab(pendingTab);
        setPendingTab(null);
      }}
    >
      {displayedTab === "register" && audience === "survivor" ? (
        <RegisterForm onTabChange={selectTab} />
      ) : (
        <LoginForm redirectTo={redirectTo} onTabChange={selectTab} audience={audience} />
      )}
    </motion.div>
  );

  if (audience === "organisation") {
    return <div className="w-full">{form}</div>;
  }

  return (
    <AuthCard height={cardHeight}>
      <div
        ref={formCellRef}
        className="flex items-center px-6 py-8 sm:px-10 sm:py-10 lg:px-9"
      >
        {form}
      </div>

      <AuthVisualPanel height={cardHeight} reduceMotion={shouldReduceMotion} audience={audience} />
    </AuthCard>
  );
}
