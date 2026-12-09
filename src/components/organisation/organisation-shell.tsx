"use client";

import { TestPhaseBanner } from "@/components/ui/test-phase-banner";

import { HeaderSearch, HeaderNotifications } from "@/components/workspace/header-tools";
import { ReportFeedbackButton } from "@/components/feedback/report-feedback-button";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen, BriefcaseBusiness, FileText, FlaskConical, LayoutDashboard, LogOut,
  Menu, MessageSquare, Settings, UserRound, UsersRound, X,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

import { Button } from "@/components/ui/button";
import { organisationEntrance } from "@/components/organisation/motion-config";
import { logoutAction } from "@/features/auth";

const navigation = [
  { label: "Dashboard", href: "/organisation/dashboard", icon: LayoutDashboard },
  { label: "Cases", href: "/organisation/cases", icon: BriefcaseBusiness },
  { label: "Case documents", href: "/organisation/documents", icon: FileText },
  { label: "Lawyers", href: "/organisation/users", icon: UsersRound },
  { label: "Team", href: "/organisation/team", icon: UsersRound },
  { label: "Survivor resources", href: "/organisation/resources", icon: BookOpen },
  { label: "Knowledge Hub", href: "/organisation/knowledge-hub", icon: BookOpen },
  { label: "Feedback", href: "/organisation/feedback", icon: MessageSquare },
  { label: "AI Sandbox", href: "/organisation/knowledge", icon: FlaskConical },
] as const;

type OrganisationShellProps = {
  children: ReactNode;
  user: { firstName: string | null; lastName: string | null; email: string };
};

export function OrganisationShell({ children, user }: OrganisationShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const reducedMotion = useReducedMotion();
  const initials = `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase() || user.email[0]?.toUpperCase() || "U";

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
    <div className="relative isolate flex h-full flex-col overflow-hidden bg-brand-primary-dark text-white">
      <Image
        src="/community/landscape.svg"
        alt=""
        fill
        sizes="(max-width: 1023px) 82vw, 248px"
        loading="eager"
        className="-z-10 object-cover object-center"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-brand-primary-dark/55" />
      <div className="relative flex h-[62px] shrink-0 items-center border-b border-white/45 px-5">
        <Link href="/organisation/dashboard" aria-label="Justice Intake organization dashboard" onClick={() => setMenuOpen(false)} className="rounded-md">
          <Image src="/community/wordmark-light.svg" alt="Justice Intake" width={2026} height={383} className="h-auto w-[105px]" loading="eager" unoptimized />
        </Link>
      </div>
      <nav aria-label="Organization navigation" className="relative min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-5">
        {navigation.map(({ label, href, icon: Icon }) => {
          const active = pathname === href || (href === "/organisation/cases" && pathname.startsWith(`${href}/`));
          const className = "flex min-h-11 items-center gap-3 rounded-md px-4 font-heading text-sm font-medium transition-colors "+
            (active ? "bg-organisation-sand text-organisation-sand-ink" : "text-white/95 hover:bg-white/10 hover:text-white");
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} onClick={() => setMenuOpen(false)} className={className}>
              <Icon aria-hidden="true" className="size-[18px] shrink-0" strokeWidth={1.9} />{label}
            </Link>
          );
        })}
      </nav>
      <div className="relative mt-auto shrink-0 px-3 pb-3">
        <blockquote className="max-w-40 px-4 pb-4 pt-5 font-heading text-sm leading-[1.65] text-white italic">
          <span aria-hidden="true" className="mb-4 block h-px w-16 bg-white/75" />
          Advocating for a safer, more open digital society.
        </blockquote>
        <div className="border-t border-white/25 pt-2">
          <Link href="/organisation/settings" aria-current={pathname === "/organisation/settings" ? "page" : undefined} onClick={() => setMenuOpen(false)} className={"flex min-h-11 items-center gap-3 rounded-md px-4 font-heading text-sm font-medium transition-colors " + (pathname === "/organisation/settings" ? "bg-organisation-sand text-organisation-sand-ink" : "text-white/85 hover:bg-white/10 hover:text-white")}>
            <Settings aria-hidden="true" className="size-[18px]" strokeWidth={1.9} />Settings
          </Link>
          <form action={logoutAction}>
            <input type="hidden" name="audience" value="organisation" />
            <button type="submit" className="flex min-h-11 w-full items-center gap-3 rounded-md px-4 text-left font-heading text-sm font-medium text-white transition-colors hover:bg-white/10">
              <LogOut aria-hidden="true" className="size-[18px]" strokeWidth={1.9} />Logout
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="dashboard-typography min-h-dvh bg-card lg:pl-[248px]">
      <motion.aside {...organisationEntrance("sidebar", 0, reducedMotion)} className="fixed inset-y-0 left-0 z-40 hidden w-[248px] lg:block">{sidebar}</motion.aside>
      {menuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close navigation menu" className="absolute inset-0 bg-brand-primary-dark/40" onClick={() => setMenuOpen(false)} />
          <aside className="relative h-full w-[min(82vw,248px)] shadow-card">{sidebar}</aside>
        </div>
      ) : null}
      <motion.header {...organisationEntrance("header", 0.04, reducedMotion)} className="fixed inset-x-0 top-0 z-30 flex h-[57px] items-center border-b border-organisation-line bg-organisation-surface px-4 lg:left-[248px] lg:px-5">
        <Button ref={menuButtonRef} type="button" variant="ghost" size="icon" className="mr-3 lg:hidden" aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
          {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </Button>
        <HeaderSearch dashboard="organisation" />
        <div className="ml-auto flex items-center gap-3 pl-4"><ReportFeedbackButton dashboard="organisation" />
          <HeaderNotifications dashboard="organisation" />
          <Link href="/organisation/profile" aria-label={`Open profile for ${user.firstName || user.email}`} title={user.email} className="flex size-8 items-center justify-center rounded-full bg-brand-primary text-white">
            {initials ? <span className="font-heading text-xs font-semibold">{initials}</span> : <UserRound aria-hidden="true" className="size-4" />}
          </Link>
        </div>
      </motion.header>
      <div className="flex min-h-dvh flex-col bg-organisation-canvas pt-[57px]">
        <main className="flex-1 bg-organisation-canvas"><TestPhaseBanner />{children}</main>
        <footer className="border-t border-organisation-line bg-organisation-canvas px-5 py-3 text-xs text-organisation-muted lg:px-9">© 2026 the deployment operator. All rights reserved.</footer>
      </div>
    </div>
  );
}
