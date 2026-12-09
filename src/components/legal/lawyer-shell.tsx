"use client";

import { TestPhaseBanner } from "@/components/ui/test-phase-banner";

import { HeaderSearch, HeaderNotifications } from "@/components/workspace/header-tools";
import { ReportFeedbackButton } from "@/components/feedback/report-feedback-button";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChatCircleDotsIcon,
  BookOpenIcon,
  BriefcaseIcon,
  CaretLeftIcon,
  CaretRightIcon,
  ClockIcon,
  GearSixIcon,
  ListIcon,
  SignOutIcon,
  SquaresFourIcon,
  XIcon,
} from "@phosphor-icons/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { LawyerVerificationBanner } from "@/components/legal/lawyer-verification-banner";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/features/auth";
import { cn } from "@/lib/utils";

const navigation = [
  { label: "My profile", href: "/legal/profile", icon: GearSixIcon, ready: true },
  { label: "Dashboard", href: "/legal/dashboard", icon: SquaresFourIcon, ready: true },
  { label: "My Cases", href: "/legal/cases", icon: BriefcaseIcon, ready: true },
  { label: "My feedback", href: "/legal/feedback", icon: ChatCircleDotsIcon, ready: true },
  { label: "Review Queue", href: "/legal/review-queue", icon: ClockIcon, ready: true },
  { label: "Knowledge Hub", href: "/legal/knowledge", icon: BookOpenIcon, ready: true },
] as const;

const logoPath = "/community/wordmark-light.svg";
const sidebarPatternPath = "/community/pattern.svg";
const sidebarTransition = {
  duration: 0.28,
  ease: [0.23, 1, 0.32, 1] as const,
};

type LawyerShellProps = {
  children: ReactNode;
  profileStatus?: "verified" | "unverified" | "unavailable";
  user: { firstName: string | null; lastName: string | null; email: string };
};

export function LawyerShell({ children, user, profileStatus }: LawyerShellProps) {
  const pathname = usePathname();
  const reducedMotion = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const initials =
    `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase() ||
    user.email[0]?.toUpperCase() ||
    "U";
  const displayName =
    [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email;

  useEffect(() => {
    if (!menuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const closeMobileMenu = () => {
    setMenuOpen(false);
    menuButtonRef.current?.focus();
  };

  const renderSidebar = (mobile = false) => (
    <div className="relative isolate flex h-full flex-col overflow-hidden bg-lawyer-sidebar-background text-white">
      <Image
        src={sidebarPatternPath}
        alt=""
        width={256}
        height={456}
        sizes="336px"
        loading="eager"
        unoptimized
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-[38%] z-0 h-[599px] w-[336px] max-w-none object-contain opacity-70"
      />

      <div
        className={cn(
          "relative z-10 flex h-[72px] shrink-0 items-center border-b border-white/15 px-4",
          collapsed && !mobile ? "justify-center" : "justify-between",
        )}
      >
        {collapsed && !mobile ? (
          <Image
            src="/community/mark-light.svg"
            alt="Justice Intake"
            width={434}
            height={507}
            className="h-8 w-auto"
            loading="eager"
            unoptimized
          />
        ) : (
          <Link
            href="/legal/dashboard"
            aria-label="Justice Intake Legal Advisor dashboard"
            onClick={mobile ? closeMobileMenu : undefined}
            className="min-w-0 rounded-sm focus-visible:outline-none"
          >
            <Image
              src={logoPath}
              alt="Justice Intake"
              width={2026}
              height={383}
              className="h-auto w-[132px]"
              loading="eager"
              unoptimized
            />
            <span className="mt-0.5 block text-xs leading-none text-white/75">
              Legal Advisor
            </span>
          </Link>
        )}

        {mobile ? (
          <Button
            ref={closeButtonRef}
            type="button"
            variant="ghost"
            size="icon-sm"
            className="text-white hover:bg-white/10 hover:text-white"
            aria-label="Close navigation menu"
            onClick={closeMobileMenu}
          >
            <XIcon aria-hidden="true" />
          </Button>
        ) : null}
      </div>

      <nav
        aria-label="Lawyer navigation"
        className={cn(
          "relative z-10 min-h-0 flex-1 space-y-1 overflow-y-auto py-5",
          collapsed && !mobile ? "px-2" : "px-3",
        )}
      >
        {navigation.map(({ label, href, icon: Icon, ready }) => {
          const active =
            pathname === href ||
            (href !== "/legal/dashboard" && pathname.startsWith(`${href}/`));
          const itemClass = cn(
            "flex min-h-11 items-center gap-3 rounded-lg px-3 font-heading text-sm font-medium transition-[background-color,color,padding] duration-200",
            collapsed && !mobile && "justify-center px-0",
            active
              ? "bg-white/10 text-white"
              : "text-white/75 hover:bg-white/10 hover:text-white",
          );
          const itemContent = (
            <>
              <Icon aria-hidden="true" className="size-5 shrink-0" weight="regular" />
              <AnimatePresence initial={false}>
                {(!collapsed || mobile) && (
                  <motion.span
                    key={label}
                    initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -6 }}
                    transition={reducedMotion ? { duration: 0.12 } : sidebarTransition}
                    className="overflow-hidden whitespace-nowrap"
                  >
                    {label}
                  </motion.span>
                )}
              </AnimatePresence>
            </>
          );

          return ready ? (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              aria-label={collapsed && !mobile ? label : undefined}
              title={collapsed && !mobile ? label : undefined}
              onClick={mobile ? closeMobileMenu : undefined}
              className={itemClass}
            >
              {itemContent}
            </Link>
          ) : (
            <span
              key={href}
              aria-disabled="true"
              aria-label={collapsed && !mobile ? `${label}, coming soon` : undefined}
              title="Coming soon"
              className={cn(itemClass, "cursor-not-allowed opacity-75")}
            >
              {itemContent}
            </span>
          );
        })}
      </nav>

      <div className="relative z-10 mt-auto shrink-0 border-t border-white/15 px-3 py-4">
        <div className="space-y-1">
          <Link
            href="/legal/settings"
            aria-label={collapsed ? "Settings" : undefined}
            title="Settings"
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-white/65",
              collapsed && !mobile && "justify-center px-0",
            )}
          >
            <GearSixIcon aria-hidden="true" className="size-5 shrink-0" />
            <AnimatePresence initial={false}>
              {(!collapsed || mobile) && (
                <motion.span
                  initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -6 }}
                  transition={reducedMotion ? { duration: 0.12 } : sidebarTransition}
                  className="overflow-hidden whitespace-nowrap"
                >
                  Settings
                </motion.span>
              )}
            </AnimatePresence>
          </Link>

          <form action={logoutAction}>
            <input type="hidden" name="audience" value="lawyer" />
            <button
              type="submit"
              aria-label={collapsed && !mobile ? "Logout" : undefined}
              title={collapsed && !mobile ? "Logout" : undefined}
              onClick={mobile ? closeMobileMenu : undefined}
              className={cn(
                "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white",
                collapsed && !mobile && "justify-center px-0",
              )}
            >
              <SignOutIcon aria-hidden="true" className="size-5 shrink-0" />
              <AnimatePresence initial={false}>
                {(!collapsed || mobile) && (
                  <motion.span
                    initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -6 }}
                    transition={reducedMotion ? { duration: 0.12 } : sidebarTransition}
                    className="overflow-hidden whitespace-nowrap"
                  >
                    Logout
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className={cn(
        "dashboard-typography min-h-dvh bg-background transition-[padding-left] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]",
        collapsed ? "lg:pl-[76px]" : "lg:pl-[230px]",
      )}
    >
      <motion.aside
        initial={reducedMotion ? { opacity: 0.75 } : { opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0, width: collapsed ? 76 : 230 }}
        transition={reducedMotion ? { duration: 0.16 } : sidebarTransition}
        className="fixed inset-y-0 left-0 z-40 hidden overflow-visible lg:block"
      >
        {renderSidebar()}
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          className="absolute right-0 top-[18px] z-20 h-9 w-8 translate-x-1/2 rounded-full border-border bg-card text-foreground shadow-md transition-[transform,box-shadow] hover:scale-105 hover:bg-card hover:shadow-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={() => setCollapsed((value) => !value)}
        >
          {collapsed ? (
            <CaretRightIcon aria-hidden="true" weight="bold" />
          ) : (
            <CaretLeftIcon aria-hidden="true" weight="bold" />
          )}
        </Button>
      </motion.aside>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            key="lawyer-mobile-navigation"
            id="lawyer-mobile-navigation"
            initial="closed"
            animate="open"
            exit="closed"
            className="fixed inset-0 z-50 lg:hidden"
          >
            <motion.button
              type="button"
              aria-label="Close navigation menu"
              onClick={closeMobileMenu}
              variants={{ open: { opacity: 1 }, closed: { opacity: 0 } }}
              transition={reducedMotion ? { duration: 0.12 } : sidebarTransition}
              className="absolute inset-0 cursor-pointer bg-lawyer-sidebar-background/45"
            />
            <motion.aside
              variants={{
                open: { x: 0 },
                closed: { x: reducedMotion ? 0 : "-100%" },
              }}
              transition={reducedMotion ? { duration: 0.12 } : sidebarTransition}
              className="relative h-full w-[min(82vw,280px)] shadow-card"
            >
              {renderSidebar(true)}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.header
        initial={reducedMotion ? { opacity: 0.75 } : { opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={
          reducedMotion ? { duration: 0.16 } : { ...sidebarTransition, delay: 0.04 }
        }
        className={cn(
          "fixed inset-x-0 top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-card px-4 transition-[left] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] sm:px-6",
          collapsed ? "lg:left-[76px]" : "lg:left-[230px]",
        )}
      >
        <Button
          ref={menuButtonRef}
          type="button"
          variant="ghost"
          size="icon"
          className="shrink-0 lg:hidden"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="lawyer-mobile-navigation"
          onClick={() => setMenuOpen((value) => !value)}
        >
          {menuOpen ? <XIcon aria-hidden="true" /> : <ListIcon aria-hidden="true" />}
        </Button>

        <HeaderSearch dashboard="lawyer" />
        <div className="ml-auto flex items-center gap-3 sm:gap-5"><ReportFeedbackButton dashboard="lawyer" />
          <HeaderNotifications dashboard="lawyer" />
          <span aria-hidden="true" className="hidden h-8 w-px bg-border sm:block" />
          <Link
            href="/legal/profile"
            aria-label={`Open profile for ${displayName}`}
            title={user.email}
            className="flex items-center gap-3"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-primary-dark font-heading text-xs font-semibold text-white">
              {initials}
            </span>
            <span className="hidden min-w-0 sm:block">
              <span className="block max-w-40 truncate font-heading text-sm font-semibold text-foreground">
                {displayName}
              </span>
              <span className="block text-xs text-muted-foreground">Legal Advisor</span>
            </span>
          </Link>
        </div>
      </motion.header>

      <div className="flex min-h-dvh flex-col pt-16">
        <main className="min-w-0 flex-1"><TestPhaseBanner /><LawyerVerificationBanner status={profileStatus ?? "unavailable"} />{children}</main>
        <footer className="border-t border-border bg-card px-5 py-4 text-xs text-muted-foreground sm:px-8">
          © 2026 the deployment operator. All rights reserved.
        </footer>
      </div>
    </div>
  );
}
