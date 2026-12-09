"use client";

import { useQuery } from "@tanstack/react-query";
import type { z } from "zod";
import { dashboardSchema } from "@/features/legal-workspace/schemas";
import { dashboardForUi } from "@/features/legal-workspace/adapters";
import { legalCaseHref } from "@/features/legal-workspace/navigation";
import { browserApiRequest } from "@/lib/api/browser";
import { ApiError } from "@/lib/api/client";
import { motion, useReducedMotion } from "motion/react";
import { organisationEntrance } from "@/components/organisation/motion-config";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CircleAlert,
  CircleCheck,
  FileText,
  Folder,
  Mail,
  MessageCircle,
  Pencil,
  Scale,
  Upload,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type {
  LawyerDashboardData,
  LawyerDashboardMetric,
  LawyerFocusTask,
  LawyerRecentActivity,
} from "@/components/legal/lawyer-dashboard-data";

const metricIcons = {
  folder: Folder,
  priority: CircleAlert,
  document: FileText,
  message: Mail,
} as const;

const taskIcons = {
  document: FileText,
  pencil: Pencil,
  message: MessageCircle,
  check: CircleCheck,
} as const;

const activityIcons = {
  upload: Upload,
  message: MessageCircle,
  check: Check,
  document: FileText,
} as const;

const statusStyles = {
  urgent: "bg-emergency/10 text-emergency",
  ready: "bg-success/10 text-success",
  review: "bg-brand-blue-surface text-brand-primary",
  message: "bg-purple-50 text-purple-700",
} as const;

const activityStyles = {
  purple: "bg-purple-50 text-purple-600",
  blue: "bg-sky-50 text-sky-600",
  green: "bg-emerald-50 text-emerald-600",
} as const;

function DashboardHeading({ firstName }: { firstName: string }) {
  const today = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Lagos",
  }).format(new Date());

  return (
    <div className="dashboard-typography mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="dashboard-type-page-title font-heading font-bold leading-tight tracking-[-0.035em] text-foreground">
          Good morning, <span className="text-brand-primary">{firstName}</span>
        </h1>
        <p className="dashboard-type-body mt-1 text-muted-foreground">
          Here are the items that need your attention today.
        </p>
      </div>
      <div className="ml-auto pt-1 text-right">
        <p className="dashboard-type-meta font-mono font-medium text-foreground">{today}</p>
        <p className="dashboard-type-meta mt-1 text-muted-foreground">People. Justice. Dignity.</p>
      </div>
    </div>
  );
}

function MetricCard({ metric }: { metric: LawyerDashboardMetric }) {
  const Icon = metricIcons[metric.icon];
  const urgent = metric.tone === "urgent";

  return (
    <Card className="flex min-h-[112px] flex-row items-center gap-4 rounded-xl border-border p-4 shadow-none ring-0 sm:px-5">
      <span
        className={`flex size-11 shrink-0 items-center justify-center rounded-full ${
          urgent
            ? "bg-emergency/10 text-emergency"
            : "bg-brand-blue-surface text-brand-primary-dark"
        }`}
      >
        <Icon aria-hidden="true" className="size-[18px]" strokeWidth={1.8} />
      </span>
      <div className="min-w-0">
        <p className="dashboard-type-metric font-heading font-bold leading-none tracking-[-0.03em] text-foreground">
          {metric.value ?? "—"}
        </p>
        <h2 className="dashboard-type-label mt-1 font-heading font-semibold leading-5 text-foreground">
          {metric.label}
        </h2>
        <p className="dashboard-type-meta leading-4 text-muted-foreground">{metric.detail}</p>
      </div>
      <ArrowRight aria-hidden="true" className="ml-auto size-4 shrink-0 text-slate-400" />
    </Card>
  );
}

function MetricGrid({ metrics }: { metrics: LawyerDashboardMetric[] }) {
  return (
    <section aria-label="Casework summary" className="dashboard-typography mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map((metric) => (
        <MetricCard key={metric.id} metric={metric} />
      ))}
    </section>
  );
}

function SectionHeading({
  children,
  count,
  href,
}: {
  children: string;
  count?: number;
  href: string;
}) {
  return (
    <div className="dashboard-typography flex min-h-11 items-center justify-between gap-3 border-b border-border px-5 sm:px-6">
      <h2 className="dashboard-type-section-title font-heading font-bold tracking-[-0.02em] text-foreground">
        {children}
        {count !== undefined && (
          <span className="dashboard-type-meta ml-2 inline-flex size-5 items-center justify-center rounded-full bg-rose-500 font-bold text-white">
            {count}
          </span>
        )}
      </h2>
      <Link href={href} className="dashboard-type-meta inline-flex min-h-10 items-center gap-1 rounded-md font-semibold text-brand-primary focus-visible:ring-2 focus-visible:ring-ring">
        View all <ArrowRight aria-hidden="true" className="size-3.5" />
      </Link>
    </div>
  );
}

function AttentionTable({ data }: { data: LawyerDashboardData }) {
  if (data.attentionCases.length === 0) {
    return (
      <div className="dashboard-typography px-6 py-10 text-center">
        <CircleCheck aria-hidden="true" className="mx-auto size-7 text-success" />
        <p className="dashboard-type-label mt-3 font-heading font-semibold text-foreground">
          You’re all caught up
        </p>
        <p className="dashboard-type-meta mt-1 text-muted-foreground">
          Cases needing your attention will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="dashboard-typography overflow-x-auto px-5 sm:px-6">
      <table className="w-full min-w-[610px] table-fixed border-collapse text-left">
        <colgroup>
          <col className="w-[21%]" />
          <col className="w-[22%]" />
          <col className="w-[26%]" />
          <col className="w-[12%]" />
          <col className="w-[16%]" />
          <col className="w-[3%]" />
        </colgroup>
        <thead>
          <tr className="dashboard-type-meta h-[52px] border-b border-border font-medium text-slate-400">
            <th scope="col" className="pr-2 font-medium">Case ID</th>
            <th scope="col" className="pr-2 font-medium">Issue and snapshot</th>
            <th scope="col" className="pr-2 font-medium">Status</th>
            <th scope="col" className="pr-2 font-medium">Last activity</th>
            <th scope="col" className="pr-2 font-medium">Action</th>
            <th scope="col"><span className="sr-only">Open case</span></th>
          </tr>
        </thead>
        <tbody>
          {data.attentionCases.map((caseItem) => (
            <tr key={caseItem.id} className="min-h-[58px] border-b border-border/70 last:border-0">
              <td className="py-3 pr-2 align-middle">
                <span className="dashboard-type-data inline-flex items-center gap-1.5 break-words font-heading font-semibold text-foreground">
                  <span
                    aria-hidden="true"
                    className={`size-2 shrink-0 rounded-full ${caseItem.statusTone === "urgent" ? "bg-rose-500" : caseItem.statusTone === "ready" ? "bg-emerald-500" : caseItem.statusTone === "review" ? "bg-sky-500" : "bg-purple-500"}`}
                  />
                  # {caseItem.id}
                </span>
              </td>
              <td className="dashboard-type-data py-3 pr-2 align-middle leading-[1.4] text-foreground">
                {caseItem.issue ? <p className="mb-0.5 font-medium">{caseItem.issue}</p> : null}
                <p className="line-clamp-2 break-words text-muted-foreground">{caseItem.summary}</p>
              </td>
              <td className="py-3 pr-2 align-middle">
                <Badge className={`dashboard-type-meta h-auto max-w-full whitespace-normal rounded-full px-2 py-1 font-medium leading-[1.3] ${statusStyles[caseItem.statusTone]}`}>
                  {caseItem.status}
                </Badge>
              </td>
              <td className="dashboard-type-meta py-3 pr-2 align-middle font-mono text-muted-foreground">
                {caseItem.lastActivity}
              </td>
              <td className="py-3 pr-2 align-middle">
                <Link href={caseItem.caseId ? legalCaseHref(caseItem.caseId) : "/legal/cases"} className={`dashboard-type-meta inline-flex max-w-full items-center justify-center rounded-full px-2 py-1 text-center font-semibold leading-[1.3] sm:px-2.5 ${caseItem.statusTone === "urgent" ? "bg-rose-50 text-rose-600" : caseItem.statusTone === "ready" ? "bg-sky-50 text-sky-700" : "bg-sky-50 text-sky-700"}`}>
                  {caseItem.action}
                </Link>
              </td>
              <td className="py-3 align-middle text-right text-slate-400">
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function NeedsAttention({ data }: { data: LawyerDashboardData }) {
  return (
    <Card className="dashboard-typography overflow-hidden rounded-xl border-border p-0 shadow-none ring-0">
      <SectionHeading href="/legal/cases" count={data.attentionTotal ?? data.attentionCases.length}>Needs Attention</SectionHeading>
      <AttentionTable data={data} />
    </Card>
  );
}

function FocusIcon({ task }: { task: LawyerFocusTask }) {
  const Icon = taskIcons[task.icon];
  return <Icon aria-hidden="true" className="size-3.5 shrink-0 text-slate-500" strokeWidth={1.8} />;
}

function TodaysFocus({ tasks }: { tasks: LawyerFocusTask[] }) {
  return (
    <Card className="dashboard-typography overflow-hidden rounded-xl border-border p-0 shadow-none ring-0">
      <div className="px-5 pt-5">
        <h2 className="dashboard-type-section-title font-heading font-bold tracking-[-0.02em] text-foreground">
          Today’s Focus
        </h2>
      </div>
      {tasks.length === 0 ? (
        <p className="dashboard-type-body px-5 py-8 text-muted-foreground">No focus items for today.</p>
      ) : (
        <ul className="px-5 pb-3 pt-2">
          {tasks.map((task) => (
            <li key={task.id} className="flex min-h-[48px] items-center gap-2 border-b border-border/70 last:border-0">
              <FocusIcon task={task} />
              <span className="dashboard-type-data min-w-0 flex-1 leading-[1.4] text-foreground">{task.label}</span>
              <Badge variant="secondary" className="dashboard-type-meta size-6 justify-center rounded-full bg-slate-100 p-0 text-slate-600">
                {task.count}
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function RecentActivity({ activities }: { activities: LawyerRecentActivity[] }) {
  return (
    <Card className="dashboard-typography overflow-hidden rounded-xl border-border p-0 shadow-none ring-0">
      <SectionHeading href="/legal/cases">Recent Activity</SectionHeading>
      {activities.length === 0 ? (
        <p className="dashboard-type-body px-6 py-9 text-center text-muted-foreground">
          New case activity will appear here.
        </p>
      ) : (
        <ul className="px-5 sm:px-6">
          {activities.map((activity) => {
            const Icon = activityIcons[activity.icon];
            const occurredAt = new Date(activity.occurredAt);
            const formattedTime = new Intl.DateTimeFormat("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
              hour12: true,
              timeZone: "Africa/Lagos",
            })
              .format(occurredAt)
              .replace("am", "AM")
              .replace("pm", "PM");
            return (
              <li key={activity.id} className="flex min-h-[56px] items-center gap-3 border-b border-border/70 last:border-0">
                <span className={`flex size-7 shrink-0 items-center justify-center rounded-full ${activityStyles[activity.tone]}`}>
                  <Icon aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
                </span>
                <p className="dashboard-type-data min-w-0 flex-1 leading-[1.4] text-foreground">
                  {activity.caseId ? <Link href={legalCaseHref(activity.caseId)} className="underline underline-offset-4">{activity.description}</Link> : activity.description}
                </p>
                <time dateTime={occurredAt.toISOString()} className="dashboard-type-meta max-w-28 shrink-0 text-right font-mono text-muted-foreground">
                  {formattedTime}
                </time>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function JusticeReminder() {
  return (
    <Card className="dashboard-typography relative isolate min-h-[230px] overflow-hidden rounded-xl border-sky-100 bg-sky-50/60 p-6 shadow-[0_2px_10px_rgb(25_84_123_/_0.07)] ring-0">
      <Image
        src="/community/pattern.svg"
        alt=""
        fill
        sizes="320px"
        unoptimized
        aria-hidden="true"
        className="pointer-events-none z-0 object-cover object-right-bottom"
      />
      <div className="relative z-10 my-auto flex gap-4">
        <Scale aria-hidden="true" className="mt-1 size-11 shrink-0 text-brand-primary-dark" strokeWidth={1.8} />
        <div>
          <h2 className="dashboard-type-section-title font-heading font-bold leading-[1.35] text-foreground">
            Every careful review brings a survivor one step closer to justice.
          </h2>
          <p className="dashboard-type-data mt-2 leading-5 text-muted-foreground">
            Your work makes a real difference in people’s lives.
          </p>
          <Button
            nativeButton={false} render={<Link href="/legal/cases" />}
            className="dashboard-type-meta mt-4 h-9 rounded-full bg-brand-primary-dark px-5 font-semibold text-white hover:bg-brand-primary-dark disabled:opacity-65"
          >
            View my cases <ArrowRight aria-hidden="true" className="size-3" />
          </Button>
        </div>
      </div>
    </Card>
  );
}

export function LawyerOverviewSection({ firstName, initialOverview, initialError }: {
  firstName: string;
  initialOverview: z.infer<typeof dashboardSchema> | null;
  initialError: string | null;
}) {
  const reducedMotion = useReducedMotion();
  const query = useQuery({
    queryKey: ["legal", "overview"],
    queryFn: async ({ signal }) => dashboardSchema.parse(await browserApiRequest("/api/legal/dashboard", { signal })),
    initialData: initialOverview ?? undefined, staleTime: 0, refetchInterval: 15_000, refetchOnWindowFocus: "always",
  });
  const failure = query.error;
  const denied = failure instanceof ApiError && [401, 403].includes(failure.status);
  const record = denied ? null : query.data ?? null;
  const data = record ? dashboardForUi(record) : null;
  const error = denied
    ? failure.status === 401 ? "Please sign in again to view your overview." : "Lawyer access is required."
    : query.isError || (!record && initialError)
      ? "We couldn’t refresh your overview."
      : null;
  return (
    <div className="dashboard-typography mx-auto w-full max-w-[1440px] overflow-x-clip px-5 py-7 sm:px-7 lg:px-8">
      <motion.div {...organisationEntrance("content", 0.06, reducedMotion)}>
        <DashboardHeading firstName={firstName} />
        <div className="mb-4 flex flex-wrap items-center justify-end gap-3">
          <p className="dashboard-type-meta text-muted-foreground">{data?.generatedAt ? `Updated ${new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC", timeZoneName: "short" }).format(new Date(data.generatedAt))}` : "Overview unavailable"}</p>
          <Button variant="soft-outline" disabled={query.isFetching} onClick={() => void query.refetch()}>Refresh overview</Button>
        </div>
      </motion.div>
      {error ? <p role="alert" className="mb-4 rounded-lg border border-destructive p-4 text-destructive">{error} {data ? "Showing the last successful update." : "Refresh overview to try again."}</p> : null}
      <motion.div {...organisationEntrance("content", 0.1, reducedMotion)}>
        <MetricGrid metrics={data?.metrics ?? [
          { id: "active", label: "Active Cases", icon: "folder", tone: "neutral", detail: "Currently in your care", value: null },
          { id: "priority", label: "High Priority", icon: "priority", tone: "urgent", detail: "Staff-reviewed priority", value: null },
          { id: "review", label: "Pending Review", icon: "document", tone: "neutral", detail: "Cases needing review", value: null },
          { id: "messages", label: "Unread Messages", icon: "message", tone: "neutral", detail: "In your case conversations", value: null },
        ]} />
      </motion.div>
      {data ? <motion.div {...organisationEntrance("content", 0.14, reducedMotion)} className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,2.45fr)_minmax(260px,1fr)]">
        <div className="grid min-w-0 gap-5">
          <NeedsAttention data={data} />
          <RecentActivity activities={data.recentActivity} />
        </div>
        <aside aria-label="Daily focus and encouragement" className="grid gap-5 sm:grid-cols-2 xl:grid-cols-1">
          <TodaysFocus tasks={data.focusTasks} />
          <JusticeReminder />
        </aside>
      </motion.div> : <p className="py-8 text-muted-foreground">Casework details unavailable.</p>}
    </div>
  );
}
