"use client";

import { PendingReportTasks } from "./pending-report-tasks";
import { DashboardGuidanceCarousel } from "./dashboard-guidance-carousel";
import Link from "next/link";
import { ArrowRightIcon, ClockCounterClockwiseIcon, FileTextIcon, PlusIcon, ShieldCheckIcon, SparkleIcon } from "@phosphor-icons/react/dist/ssr";
import { motion, useReducedMotion } from "motion/react";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Case, CaseStatus } from "@/features/cases/types";

const entranceEase = [0.23, 1, 0.32, 1] as const;

function entrance(delay: number, reducedMotion: boolean | null) {
  return {
    initial: reducedMotion
      ? { opacity: 0.72 }
      : { opacity: 0.01, transform: "translate3d(0, 12px, 0)" },
    animate: { opacity: 1, transform: "translate3d(0, 0, 0)" },
    transition: {
      delay: reducedMotion ? 0 : delay,
      duration: reducedMotion ? 0.16 : 0.26,
      ease: entranceEase,
    },
  };
}

const stages: CaseStatus[] = ["submitted", "under_review", "lawyer_assigned", "evidence_verified", "court_ready"];
const statusCopy: Record<CaseStatus, { label: string; next: string }> = {
  draft: { label: "Draft", next: "Complete your report when you are ready." },
  submitted: { label: "Submitted", next: "Next: initial review." },
  under_review: { label: "Under review", next: "Next: lawyer assignment." },
  lawyer_assigned: { label: "Lawyer assigned", next: "Next: evidence verification." },
  evidence_verified: { label: "Evidence verified", next: "Next: affidavit review and court readiness." },
  court_ready: { label: "Court ready", next: "Your case is ready for the next legal step." },
  closed: { label: "Closed", next: "This case has been completed." },
};

function getStage(status: CaseStatus) {
  if (status === "draft") return 0;
  if (status === "closed") return stages.length;
  return Math.max(1, stages.indexOf(status) + 1);
}

function relativeDate(value: string) {
  const days = Math.floor((Date.now() - new Date(value).getTime()) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Intl.DateTimeFormat("en", { day: "numeric", month: "short" }).format(new Date(value));
}

function CaseProgressCard({ item }: { item: Case }) {
  const stage = getStage(item.status);
  const copy = statusCopy[item.status];
  return (
    <Card className="min-h-[270px] gap-0 py-0 shadow-none ring-border">
      <CardHeader className="grid grid-cols-[1fr_auto] gap-4 px-7 pt-7">
        <Badge variant="outline" className="font-mono text-[11px] text-brand-primary">Case #{item.case_no}</Badge>
        <span className="font-heading text-xs text-muted-foreground">{item.status === "draft" ? "Not submitted" : `Stage ${stage} of ${stages.length}`}</span>
        <CardTitle className="col-span-2 mt-2 text-xl font-semibold">{copy.label}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col px-7 pb-7 pt-8">
        <div className="flex items-center" aria-label={`Case progress: stage ${stage} of ${stages.length}`}>
          {stages.map((_, index) => {
            const step = index + 1;
            return <div key={step} className="flex flex-1 items-center last:flex-none"><span className={`size-4 shrink-0 rounded-full border-[3px] ${step < stage ? "border-brand-primary bg-brand-primary" : step === stage ? "border-brand-primary bg-card" : "border-border bg-card"}`} />{index < stages.length - 1 ? <span className="h-px flex-1 bg-border" /> : null}</div>;
          })}
        </div>
        <div className="mt-auto pt-8"><p className="font-heading text-sm font-semibold text-brand-primary">{copy.label}.</p><p className="mt-1 text-sm leading-5 text-muted-foreground">{copy.next}</p></div>
      </CardContent>
    </Card>
  );
}

export function AuthenticatedHome({ alias, cases, casesHref = "/survivor/cases" }: { alias?: string | null; cases: Case[]; casesHref?: string }) {
  const reducedMotion = useReducedMotion();
  const active = cases.filter((item) => item.status !== "closed" && item.status !== "draft")
    .sort((a, b) => new Date(b.last_updated).getTime() - new Date(a.last_updated).getTime());
  const drafts = cases.filter((item) => item.status === "draft");
  const recommendations = active.filter((item) => item.action_needed);
  const recent = [...cases].sort((a, b) => new Date(b.last_updated).getTime() - new Date(a.last_updated).getTime()).slice(0, 4);
  return (
    <div className="mx-auto w-full max-w-[1390px] px-5 py-8 sm:px-8 lg:px-10 lg:py-12">
      <motion.header {...entrance(0.08, reducedMotion)} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div>
          <h1 className="text-3xl font-bold tracking-[-0.03em] text-brand-primary md:text-[42px]">Welcome back, {alias?.trim() || "there"}</h1>
          <p className="mt-2 text-base text-muted-foreground md:text-lg">You have <strong className="font-semibold text-foreground">{active.length}</strong> active {active.length === 1 ? "case" : "cases"}{recommendations.length ? <> and <strong className="font-semibold text-foreground">{recommendations.length}</strong> pending AI {recommendations.length === 1 ? "recommendation" : "recommendations"}.</> : "."}</p>
          {drafts.length ? <p className="mt-1 text-sm text-muted-foreground">{drafts.length} {drafts.length === 1 ? "draft report is" : "draft reports are"} not yet submitted. <Link href={casesHref} className="text-brand-primary underline underline-offset-4">View reports</Link></p> : null}
        </div>
        {casesHref === "/survivor/cases" && cases.length > 0 ? (
          <Link href="/survivor/safety" className={buttonVariants({ variant: "secondary", className: "min-h-11 ring-1 ring-brand-primary/25 ring-inset" })}>
            <ShieldCheckIcon data-icon="inline-start" aria-hidden="true" />
            Safety and contact
          </Link>
        ) : null}
      </motion.header>

      {casesHref === "/survivor/cases" ? <PendingReportTasks /> : null}
      <DashboardGuidanceCarousel />
      <section aria-label="Case overview" className="mt-10 grid grid-cols-1 gap-6 xl:grid-cols-3">
        {active.slice(0, 2).map((item, index) => <motion.div key={item.id} {...entrance(0.15 + index * 0.06, reducedMotion)}><CaseProgressCard item={item} /></motion.div>)}
        <motion.div {...entrance(0.27, reducedMotion)}><Link href="/survivor/reports/new" className="group flex min-h-[270px] h-full flex-col items-center justify-center rounded-xl border border-dashed border-border bg-white/30 px-6 text-center transition-colors duration-200 hover:border-brand-interactive hover:bg-brand-blue-surface/45 focus-visible:ring-3 focus-visible:ring-ring/30"><span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground group-hover:bg-card group-hover:text-brand-primary"><PlusIcon aria-hidden="true" className="size-6" /></span><span className="mt-4 font-heading font-semibold">Start a new case</span></Link></motion.div>
      </section>

      <section aria-label="Dashboard updates" className="mt-8 grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,2fr)_minmax(320px,0.95fr)]">
        <motion.div {...entrance(0.33, reducedMotion)}><Card className="h-full gap-0 py-0 shadow-none ring-border"><CardHeader className="border-b px-7 py-5"><CardTitle className="text-lg font-bold">Recent activity</CardTitle></CardHeader><CardContent className="px-7 py-0">
          {recent.length ? <ul>{recent.map((item, index) => <li key={item.id} className={`flex items-center gap-4 py-4 ${index ? "border-t" : ""}`}><FileTextIcon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" /><span className="min-w-0 flex-1 truncate text-sm">Case #{item.case_no} updated to {statusCopy[item.status].label.toLowerCase()}</span><time dateTime={item.last_updated} className="shrink-0 text-xs text-muted-foreground">{relativeDate(item.last_updated)}</time></li>)}</ul> : <div className="flex min-h-48 flex-col items-center justify-center text-center"><ClockCounterClockwiseIcon aria-hidden="true" className="size-7 text-muted-foreground" /><p className="mt-3 font-heading font-semibold">No activity yet</p><p className="mt-1 text-sm text-muted-foreground">Updates to your cases will appear here.</p></div>}
        </CardContent></Card></motion.div>
        <motion.div {...entrance(0.39, reducedMotion)}><Card className="h-full min-h-[350px] gap-0 bg-brand-primary-dark py-0 text-white shadow-none ring-0"><CardHeader className="px-7 pt-7"><CardTitle className="flex items-center gap-2 text-lg font-bold text-white"><SparkleIcon aria-hidden="true" className="size-5 text-brand-gold-soft" />Recommendations</CardTitle></CardHeader><CardContent className="flex flex-1 flex-col px-7 pb-7 pt-4">
          {recommendations.length ? <p className="text-sm leading-6 text-white/75">Review the recommended next steps for <strong className="text-white">Case #{recommendations[0].case_no}</strong>.</p> : <div><ShieldCheckIcon aria-hidden="true" className="size-7 text-brand-gold-soft" /><p className="mt-3 text-sm leading-6 text-white/75">You’re all caught up. New recommendations will appear here.</p></div>}
          <Button render={<Link href={casesHref} />} nativeButton={false} variant="secondary" className="mt-auto w-full justify-between bg-white text-foreground hover:bg-brand-blue-surface">Review cases<ArrowRightIcon data-icon="inline-end" aria-hidden="true" /></Button>
        </CardContent></Card></motion.div>
      </section>
    </div>
  );
}
