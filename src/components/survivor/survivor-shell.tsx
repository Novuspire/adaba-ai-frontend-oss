"use client";

import { TestPhaseBanner } from "@/components/ui/test-phase-banner";

import { HeaderSearch, HeaderNotifications } from "@/components/workspace/header-tools";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BriefcaseIcon, ChatCircleDotsIcon, FilePlusIcon, GearSixIcon, ListIcon, SignOutIcon, SquaresFourIcon, StackIcon, XIcon } from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { logoutAction } from "@/features/auth";

const navigation = [
  { label: "Dashboard", href: "/survivor/dashboard", icon: SquaresFourIcon },
  { label: "My Cases", href: "/survivor/cases", icon: BriefcaseIcon },
  { label: "My feedback", href: "/survivor/feedback", icon: ChatCircleDotsIcon },
  { label: "Resources", href: "/survivor/resources", icon: StackIcon },
] as const;
const logoPath = "/community/wordmark-dark.svg";

type SurvivorShellProps = {
  children: ReactNode;
  user: { alias?: string | null };
};

export function SurvivorShell({ children, user }: SurvivorShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const reducedMotion = useReducedMotion();
  const displayName = user.alias?.trim() || "Survivor";
  const initials = displayName.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();

  useEffect(() => {
    if (!menuOpen) return;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [menuOpen]);

  const sidebar = (
    <div className="flex h-full flex-col bg-card">
      <div className="flex h-[72px] items-center border-b px-6">
        <Link href="/survivor/dashboard" aria-label="Justice Intake survivor dashboard" className="rounded-md">
          <Image src={logoPath} alt="Justice Intake" width={2026} height={383} className="h-auto w-[140px]" loading="eager" unoptimized />
        </Link>
      </div>
      <nav aria-label="Survivor navigation" className="space-y-1 px-3 py-7">
        {navigation.map((item) => {
          const active = pathname === item.href || (item.href !== "/survivor/dashboard" && pathname.startsWith(`${item.href}/`));
          const Icon = item.icon;
          return <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} onClick={() => setMenuOpen(false)} className="flex min-h-12 items-center gap-3 rounded-lg px-4 font-heading text-sm font-semibold text-muted-foreground transition-colors duration-200 hover:bg-muted hover:text-brand-primary aria-[current=page]:bg-brand-blue-surface aria-[current=page]:text-brand-primary"><Icon aria-hidden="true" className="size-5" />{item.label}</Link>;
        })}
      </nav>
      <div className="relative mt-auto hidden h-[290px] overflow-hidden lg:block">
        <Image src="/community/pattern.svg" alt="" fill sizes="297px" loading="eager" unoptimized className="object-cover object-bottom" />
      </div>
      <div className="space-y-1 border-t px-3 py-5">
        <Link href="/survivor/settings" onClick={() => setMenuOpen(false)} className="flex min-h-12 items-center gap-3 rounded-lg px-4 font-heading text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-brand-primary"><GearSixIcon aria-hidden="true" className="size-5" />Settings</Link>
        <form action={logoutAction}><button type="submit" className="flex min-h-12 w-full items-center gap-3 rounded-lg px-4 font-heading text-sm font-medium text-brand-primary transition-colors hover:bg-muted hover:text-brand-primary-dark"><SignOutIcon aria-hidden="true" className="size-5" />Logout</button></form>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-[#F8FAFB] lg:pl-[297px]">
      <motion.aside
        className="fixed inset-y-0 left-0 z-40 hidden w-[297px] border-r lg:block"
        initial={reducedMotion ? { opacity: 0.72 } : { opacity: 0.01, transform: "translate3d(-10px, 0, 0)" }}
        animate={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
        transition={{ duration: reducedMotion ? 0.16 : 0.24, ease: [0.23, 1, 0.32, 1] }}
      >
        {sidebar}
      </motion.aside>
      {menuOpen ? <div className="fixed inset-0 z-50 lg:hidden"><button type="button" aria-label="Close navigation menu" className="absolute inset-0 bg-brand-primary-dark/30" onClick={() => setMenuOpen(false)} /><aside className="relative h-full w-[min(82vw,297px)] border-r shadow-card">{sidebar}</aside></div> : null}

      <motion.header
        className="fixed inset-x-0 top-0 z-30 flex h-[72px] items-center border-b bg-card px-4 lg:left-[297px] lg:px-9"
        initial={reducedMotion ? { opacity: 0.72 } : { opacity: 0.01, transform: "translate3d(0, -8px, 0)" }}
        animate={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
        transition={{ delay: reducedMotion ? 0 : 0.04, duration: reducedMotion ? 0.16 : 0.24, ease: [0.23, 1, 0.32, 1] }}
      >
        <Button ref={menuButtonRef} type="button" variant="ghost" size="icon" className="mr-3 lg:hidden" aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <XIcon aria-hidden="true" /> : <ListIcon aria-hidden="true" />}</Button>
        <HeaderSearch dashboard="survivor" />
        <div className="ml-auto flex items-center gap-2 sm:gap-4">
          <Link href="/survivor/reports/new" className={buttonVariants({ className: "min-h-11 px-3 sm:px-4" })}>
            <FilePlusIcon data-icon="inline-start" aria-hidden="true" className="hidden sm:block" />
            Report abuse
          </Link>
          <HeaderNotifications dashboard="survivor" />
          <Link href="/survivor/profile" aria-label={`Open profile for ${displayName}`} className="flex size-10 items-center justify-center rounded-full bg-brand-primary font-heading text-xs font-semibold text-white transition-colors hover:bg-brand-primary-dark focus-visible:ring-3 focus-visible:ring-ring/30">{initials}</Link>
        </div>
      </motion.header>

      <div className="flex min-h-dvh flex-col pt-[72px]"><main className="flex-1"><TestPhaseBanner />{children}</main><footer className="border-t bg-card px-6 py-6 text-xs text-muted-foreground sm:px-10">© 2026 the deployment operator. All rights reserved.</footer></div>
    </div>
  );
}
