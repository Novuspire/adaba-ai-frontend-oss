"use client";

import { TestPhaseBanner } from "@/components/ui/test-phase-banner";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ListIcon, XIcon } from "@phosphor-icons/react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "motion/react";
import { useEffect, useRef, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  entranceEase,
  landingEntrance,
  reducedMotionTransition,
} from "@/components/landing/motion-config";

const navigation = [
  { label: "Home", href: "/" },
  { label: "About Adaba", href: "/about" },
  { label: "How it Works", href: "/#how-it-works" },
  { label: "For Lawyers", href: "/login/lawyer?tab=register" },
] as const;

const logoPath =
  "/community/wordmark-dark.svg";

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const isScrolledRef = useRef(false);
  const pathname = usePathname();
  const { scrollY } = useScroll();
  const shouldReduceMotion = useReducedMotion();
  const isHomePage = pathname === "/";
  const hasSolidSurface = !isHomePage || isScrolled || menuOpen;

  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    if (!menuOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;

      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [menuOpen]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const nextScrolledState = scrollY.get() > 12;

      isScrolledRef.current = nextScrolledState;
      setIsScrolled(nextScrolledState);
    });

    return () => cancelAnimationFrame(frame);
  }, [scrollY]);

  useMotionValueEvent(scrollY, "change", (latest) => {
    const nextScrolledState = latest > 12;

    if (nextScrolledState === isScrolledRef.current) return;

    isScrolledRef.current = nextScrolledState;
    setIsScrolled(nextScrolledState);
  });

  return (
    <motion.header
      className={`isolate z-50 px-3 pt-3 sm:px-5 lg:px-9 ${
        isHomePage ? "fixed inset-x-0 top-0" : "sticky top-0"
      }`}
      initial={
        shouldReduceMotion
          ? { opacity: 0.88 }
          : { opacity: 0, transform: "translate3d(0, -12px, 0)" }
      }
      animate={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
      transition={
        shouldReduceMotion
          ? reducedMotionTransition
          : {
              delay: landingEntrance.navbar,
              duration: 0.56,
              ease: entranceEase,
            }
      }
    >
      <div
        className={`relative isolate mx-auto flex h-20 max-w-[1420px] items-center justify-between rounded-2xl border px-4 sm:px-5 ${
          hasSolidSurface ? "border-border/75" : "border-transparent"
        }`}
      >
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit] bg-background/95 shadow-[0_8px_28px_rgb(18_61_89_/_0.09)] backdrop-blur-sm"
          initial={false}
          animate={{ opacity: hasSolidSurface ? 1 : 0 }}
          transition={{
            duration: shouldReduceMotion ? 0.2 : 0.18,
            ease: entranceEase,
          }}
        />
        <Link
          href="/"
          aria-label="Justice Intake home"
          className="shrink-0 rounded-md"
          onClick={closeMenu}
        >
          <Image
            src={logoPath}
            alt="Justice Intake"
            width={2026}
            height={383}
            loading="eager"
            unoptimized
            className="h-auto w-[126px] sm:w-[142px]"
          />
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-8 lg:flex"
        >
          {navigation.map((item) => {
            const NavigationLink = item.href.includes("#") ? "a" : Link;
            return <NavigationLink
              key={item.href}
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
              className="relative py-3 font-heading text-sm font-semibold text-brand-primary transition-colors hover:text-brand-primary-dark aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-0 aria-[current=page]:after:bottom-0 aria-[current=page]:after:h-0.5 aria-[current=page]:after:bg-brand-gold-soft"
            >
              {item.label}
            </NavigationLink>;
          })}
        </nav>

        <Link
          href="/login"
          className={buttonVariants({ className: "hidden lg:inline-flex" })}
        >
          Sign in
        </Link>

        <Button
          ref={menuButtonRef}
          variant="ghost"
          size="icon"
          className="lg:hidden"
          type="button"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? (
            <XIcon aria-hidden="true" />
          ) : (
            <ListIcon aria-hidden="true" />
          )}
        </Button>
      </div>

      <div
        id="mobile-navigation"
        className={
          menuOpen
            ? "absolute inset-x-3 top-full mt-2 rounded-xl border bg-card shadow-card sm:inset-x-5 lg:hidden"
            : "hidden"
        }
      >
        <nav
          aria-label="Mobile navigation"
          className="mx-auto flex max-w-7xl flex-col gap-1 px-5 py-5 sm:px-8"
        >
          {navigation.map((item) => {
            const NavigationLink = item.href.includes("#") ? "a" : Link;
            return <NavigationLink
              key={item.href}
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
              className="rounded-lg px-3 py-3 font-heading text-sm font-semibold text-brand-primary hover:bg-brand-blue-surface"
              onClick={closeMenu}
            >
              {item.label}
            </NavigationLink>;
          })}
          <div className="mt-3 border-t pt-4">
            <Link
              href="/login"
              className={buttonVariants({ className: "w-full" })}
              onClick={closeMenu}
            >
              Sign in
            </Link>
          </div>
        </nav>
      </div>
      <TestPhaseBanner />
    </motion.header>
  );
}
