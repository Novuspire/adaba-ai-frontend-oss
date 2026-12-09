"use client";

import Image from "next/image";
import Link from "next/link";
import {
  FacebookLogoIcon,
  InstagramLogoIcon,
  WhatsappLogoIcon,
  XLogoIcon,
} from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";

import {
  entranceEase,
  reducedMotionTransition,
} from "@/components/landing/motion-config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const logoPath =
  "/community/wordmark-dark.svg";

const productLinks = [
  { label: "About Justice Intake", href: "/about" },
  { label: "How it works", href: "/how-it-works" },
  { label: "Support", href: "/support" },
  { label: "Register as a lawyer", href: "/login/lawyer?tab=register" },
] as const;

const resourceLinks = [
  { label: "Resources", href: "/resources" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms of Use", href: "/terms" },
  { label: "Contact", href: "/support" },
] as const;

export function SiteFooter() {
  const shouldReduceMotion = useReducedMotion();
  const initial = shouldReduceMotion
    ? { opacity: 0.88 }
    : { opacity: 0, transform: "translate3d(0, 12px, 0)" };
  const transition = (delay = 0, duration = 0.42) =>
    shouldReduceMotion
      ? { ...reducedMotionTransition, delay: Math.min(delay * 0.18, 0.2) }
      : { delay, duration, ease: entranceEase };

  return (
    <motion.footer
      className="bg-[#FDFBFA] px-5 pt-14 pb-10 sm:px-8 sm:pt-16 lg:px-12 lg:pt-[68px]"
      initial={initial}
      whileInView={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
      viewport={{ once: true, amount: 0.2 }}
      transition={transition()}
    >
      <div className="mx-auto max-w-[980px]">
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-[1.7fr_1fr_1fr] lg:gap-x-20">
          <motion.div
            initial={initial}
            whileInView={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
            viewport={{ once: true, amount: 0.2 }}
            transition={transition(0.06)}
          >
            <Link
              href="/"
              aria-label="Justice Intake home"
              className="inline-flex rounded-md"
            >
              <Image
                src={logoPath}
                alt="Justice Intake"
                width={2026}
                height={383}
                unoptimized
                className="h-auto w-[106px]"
              />
            </Link>
            <p className="mt-1 text-xs font-medium text-brand-primary">
              by the deployment operator
            </p>

            <div
              className="mt-8 flex max-w-[321px]"
              role="group"
              aria-label="Newsletter subscription"
            >
              <label className="sr-only" htmlFor="footer-email">
                Your email
              </label>
              <Input
                id="footer-email"
                type="email"
                placeholder="Your Email"
                className="h-11 rounded-r-none border-r-0 text-sm shadow-none focus-visible:relative"
              />
              <Button
                type="button"
                className="h-11 rounded-l-none px-6 shadow-none"
              >
                Subscribe
              </Button>
            </div>
          </motion.div>

          <FooterLinkGroup title="Product" links={productLinks} delay={0.12} />
          <FooterLinkGroup title="Resources" links={resourceLinks} delay={0.18} />
        </div>

        <motion.div
          className="mt-20 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between"
          initial={initial}
          whileInView={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
          viewport={{ once: true, amount: 0.2 }}
          transition={transition(0.24)}
        >
          <p className="text-sm font-medium text-brand-primary">
            © 2026 the deployment operator. All rights reserved.
          </p>
          <div
            aria-hidden="true"
            className="flex items-center gap-3 text-brand-primary"
          >
            <FacebookLogoIcon aria-hidden="true" size={18} weight="fill" />
            <XLogoIcon aria-hidden="true" size={17} weight="bold" />
            <InstagramLogoIcon aria-hidden="true" size={18} weight="regular" />
            <WhatsappLogoIcon aria-hidden="true" size={18} weight="regular" />
          </div>
        </motion.div>
      </div>
    </motion.footer>
  );
}

function FooterLinkGroup({
  title,
  links,
  delay,
}: {
  title: string;
  links: readonly { label: string; href: string }[];
  delay: number;
}) {
  const shouldReduceMotion = useReducedMotion();
  const initial = shouldReduceMotion
    ? { opacity: 0.88 }
    : { opacity: 0, transform: "translate3d(0, 12px, 0)" };
  const transition = shouldReduceMotion
    ? { ...reducedMotionTransition, delay: Math.min(delay * 0.18, 0.2) }
    : { delay, duration: 0.42, ease: entranceEase };

  return (
    <motion.nav
      aria-label={title}
      initial={initial}
      whileInView={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
      viewport={{ once: true, amount: 0.2 }}
      transition={transition}
    >
      <h2 className="font-heading text-base font-semibold text-foreground">
        {title}
      </h2>
      <ul className="mt-6 space-y-4">
        {links.map((link) => {
          const FooterLink = link.href.includes("#") ? "a" : Link;
          return <li key={link.label}>
            <FooterLink
              href={link.href}
              className="text-sm text-muted-foreground transition-colors hover:text-brand-primary focus-visible:rounded-sm"
            >
              {link.label}
            </FooterLink>
          </li>;
        })}
      </ul>
    </motion.nav>
  );
}
