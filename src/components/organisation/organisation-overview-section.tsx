"use client";
import { CaseIssueSummary } from "./case-display";
import { NewIndicator, isRecentItem, newItemHighlight } from "@/components/ui/new-indicator";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { browserApiRequest } from "@/lib/api/browser";
import { ApiError } from "@/lib/api/client";
import { formatCaseSubmission } from "@/lib/case-submission-date";
import { overviewSchema, type OrganisationOverview } from "@/features/organisation-overview/schemas";
import { caseDetailHref } from "@/features/organisation-cases/paths";
import {
  ArrowRight,
  Check,
  Clock3,
  FilePlus2,
  FileText,
  CircleAlert,
  UsersRound,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

import { Button } from "@/components/ui/button";
import { organisationEntrance } from "@/components/organisation/motion-config";

const summaryStats = [
  { label: "New submissions", metric: "new_submissions", icon: FilePlus2, tone: "blue" },
  { label: "Awaiting assignment", metric: "awaiting_assignment", icon: Clock3, tone: "gold" },
  { label: "Active cases", metric: "active", icon: UsersRound, tone: "mint" },
  { label: "Closed cases", metric: "closed", icon: Check, tone: "gold" },
] as const;
const attentionTitles = {
  assessment_failed: "Assessment needs retry",
  sharing_required: "Consent or lawyer sharing needs review",
  high_priority_unassigned: "High-priority case awaiting assignment",
};
function dateLabel(value: string | null, withTime = false) {
  if (!value) return "Not recorded";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
    ...(withTime ? { hour: "2-digit", minute: "2-digit", timeZoneName: "short" } as const : {}),
  }).format(new Date(value));
}

const toneClasses = {
  blue: { surface: "bg-brand-blue-surface", ink: "text-brand-primary" },
  red: { surface: "bg-emergency/10", ink: "text-emergency" },
  mint: { surface: "bg-organisation-mint", ink: "text-organisation-mint-ink" },
  gold: { surface: "bg-brand-warm-surface", ink: "text-brand-gold-ink" },
  neutral: { surface: "bg-muted", ink: "text-organisation-muted" },
} as const;

function OverviewHeader({ generatedAt, onRefresh, refreshing }: { generatedAt: string | null; onRefresh: () => void; refreshing: boolean }) {
  return (
    <header className="dashboard-typography mb-7 flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
      <div className="max-w-3xl">
        <h1 className="dashboard-type-page-title font-heading font-bold leading-tight tracking-[-0.03em] text-organisation-ink">Overview</h1>
        <p className="dashboard-type-body mt-1.5 leading-6 text-organisation-muted">
          Manage case intake, assign lawyers, and monitor progress across your organisation.
        </p>
      </div>
      <div className="dashboard-type-label ml-auto pt-0.5 text-right leading-6 text-organisation-muted">
        <p>{generatedAt ? <>Updated <time dateTime={generatedAt}>{dateLabel(generatedAt, true)}</time></> : "Overview unavailable"}</p>
        <Button className="mt-2" variant="soft-outline" onClick={onRefresh} disabled={refreshing}>Refresh overview</Button>
        <p className="mt-1 font-heading italic text-brand-interactive">People first.<br />Progress together.</p>
        <span aria-hidden="true" className="ml-auto mt-2 block h-0.5 w-12 bg-brand-gold-soft" />
      </div>
    </header>
  );
}

function SummaryStatsSection({ counts }: { counts: OrganisationOverview["counts"] | null }) {
  return (
    <section aria-label="Case summary" className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 xl:gap-4">
      {summaryStats.map(({ label, metric, icon: Icon, tone }) => {
        const colors = toneClasses[tone];
        return (
          <article key={label} className="dashboard-typography flex min-h-[112px] items-center gap-5 rounded-[10px] border border-organisation-line bg-organisation-surface px-5 py-4 sm:px-5">
            <span className={`flex size-[64px] shrink-0 items-center justify-center rounded-full ${colors.surface} ${colors.ink}`}>
              <Icon aria-hidden="true" className="size-[27px]" strokeWidth={1.9} />
            </span>
            <div>
              <p className="dashboard-type-metric font-heading font-bold leading-none tracking-[-0.03em] text-organisation-ink">{counts ? counts[metric] : "—"}</p>
              <h2 className="dashboard-type-label mt-2 font-medium leading-5 text-organisation-muted">{label}</h2>
            </div>
          </article>
        );
      })}
    </section>
  );
}

function IntakeActivitySection({ counts }: { counts: OrganisationOverview["counts"] | null }) {
  return (
    <section aria-labelledby="intake-activity-title" className="mb-4 rounded-[10px] border border-organisation-line bg-organisation-surface p-5 sm:p-6">
      <h2 id="intake-activity-title" className="dashboard-type-section-title font-heading font-bold text-organisation-ink">Intake activity</h2>
      <dl className="mt-4 grid gap-3 sm:grid-cols-3 sm:gap-5">
        {[
          { label: "Survivor accounts", value: counts?.survivor_accounts },
          { label: "Accounts with no report", value: counts?.accounts_without_reports },
          { label: "Draft reports", value: counts?.draft_reports },
        ].map(({ label, value }) => (
          <div key={label} className="flex items-baseline justify-between gap-3 border-t border-organisation-line pt-3 sm:block">
            <dt className="dashboard-type-label font-medium text-organisation-muted">{label}</dt>
            <dd className="dashboard-type-section-title font-heading font-bold text-organisation-ink tabular-nums sm:mt-1">{value ?? "—"}</dd>
          </div>
        ))}
      </dl>
      <p className="dashboard-type-label mt-4 text-organisation-muted">Drafts stay private until submitted.</p>
    </section>
  );
}

function CasesAwaitingAssignmentSection({ cases, unavailable }: { cases: OrganisationOverview["awaiting_cases"]; unavailable: boolean }) {
  return (
    <section aria-labelledby="assignment-title" className="dashboard-typography min-w-0 rounded-[10px] border border-organisation-line bg-organisation-surface p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 id="assignment-title" className="dashboard-type-section-title font-heading font-bold leading-tight tracking-[-0.025em] text-organisation-ink">Cases awaiting assignment</h2>
        <Link href="/organisation/cases?filter=unassigned" className="dashboard-type-label inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-md px-1 font-medium text-brand-interactive outline-none hover:text-brand-primary-dark focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
          View all <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      <div className="-mx-1 overflow-x-auto px-1">
        <table className="w-full min-w-[600px] table-fixed border-collapse text-left">
          <colgroup>
            <col className="w-[24%]" />
            <col className="w-[17%]" />
            <col className="w-[22%]" />
            <col className="w-[15%]" />
            <col className="w-[22%]" />
          </colgroup>
          <thead>
            <tr className="dashboard-type-meta border-b border-organisation-line font-medium text-organisation-muted">
              <th scope="col" className="pb-3 pr-3 font-medium">Case ID</th>
              <th scope="col" className="pb-3 pr-3 font-medium">Survivor (alias)</th>
              <th scope="col" className="pb-3 pr-3 font-medium">Issue and snapshot</th>
              <th scope="col" className="pb-3 pr-3 font-medium">Priority</th>
              <th scope="col" className="pb-3 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {cases.map((caseItem) => (
              <tr key={caseItem.id} className={`border-b border-organisation-line last:border-b-0 ${isRecentItem(caseItem.submitted_at) ? newItemHighlight : ""}`}>
                <td className="break-words py-3.5 pr-3">
                  <div className="dashboard-type-data font-heading font-semibold text-organisation-ink">{caseItem.case_no}</div>
                  <div className="dashboard-type-meta mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 leading-4 text-organisation-muted">
                    <span>{caseItem.submitted_at ? <>Submitted <time dateTime={caseItem.submitted_at}>{formatCaseSubmission(caseItem.submitted_at).date}</time></> : "Not recorded"}</span>
                    {isRecentItem(caseItem.submitted_at) ? <NewIndicator title="Submitted within the last 7 days" className="shrink-0" /> : null}
                  </div>
                </td>
                <td className="dashboard-type-data break-words py-3.5 pr-3 font-medium text-organisation-ink">{caseItem.alias}</td>
                <td className="dashboard-type-data py-3.5 pr-3 leading-5 text-organisation-muted"><CaseIssueSummary record={caseItem} /></td>
                <td className="py-3.5 pr-3">
                  <span className={`dashboard-type-meta inline-flex min-h-8 items-center rounded-md px-2.5 font-semibold ${caseItem.priority === "High" ? "bg-emergency/10 text-emergency" : caseItem.priority === "Medium" ? "bg-brand-warm-surface text-brand-gold-ink" : caseItem.priority === "Low" ? "bg-organisation-mint text-organisation-mint-ink" : "bg-muted text-organisation-muted"}`}>
                    {caseItem.priority ?? "Not reviewed"}
                  </span>
                </td>
                <td className="py-3.5 text-right">
                  <Button nativeButton={false} render={<Link href={caseDetailHref(caseItem.id)} />} size="sm" className="dashboard-type-meta h-9 bg-brand-primary-dark px-3 font-medium text-white shadow-sm hover:bg-brand-primary">
                    {caseItem.consent_recorded && caseItem.lawyer_sharing_allowed ? "Assign lawyer" : "Review case"}
                  </Button>
                </td>
              </tr>
            ))}
            {!cases.length ? <tr><td colSpan={5} className="py-8 text-center text-sm text-organisation-muted">{unavailable ? "Assignment queue unavailable." : "No cases awaiting assignment."}</td></tr> : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function LawyerWorkloadSection({ lawyers, unavailable }: { lawyers: OrganisationOverview["lawyer_workload"]; unavailable: boolean }) {
  return (
    <section aria-labelledby="workload-title" className="dashboard-typography rounded-[10px] border border-organisation-line bg-organisation-surface p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 id="workload-title" className="dashboard-type-section-title font-heading font-bold leading-tight tracking-[-0.025em] text-organisation-ink">Lawyer workload</h2>
        <Link href="/organisation/users" className="dashboard-type-label inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-md px-1 font-medium text-brand-interactive outline-none hover:text-brand-primary-dark focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
          View all <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      <div className="dashboard-type-meta grid grid-cols-[minmax(0,1fr)_auto_auto] gap-x-4 border-b border-organisation-line pb-3 font-medium text-organisation-muted">
        <span>Lawyer</span><span>Active cases</span><span>Verification</span>
      </div>
      <ul aria-label="Lawyer active case counts">
        {lawyers.map(({ id, name, active_cases, verified }) => (
          <li key={id} className="grid min-h-[58px] grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-4 border-b border-organisation-line last:border-b-0">
            <span className="flex min-w-0 items-center gap-3">
              <span aria-hidden="true" className="dashboard-type-meta flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-blue-surface font-heading font-semibold text-organisation-sand-ink">{name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join("")}</span>
              <span className="dashboard-type-data truncate font-medium text-organisation-ink">{name}</span>
            </span>
            <span className="min-w-8 text-center text-organisation-muted">{active_cases}</span>
            <span className={`dashboard-type-meta inline-flex min-h-8 min-w-[94px] items-center justify-center gap-2 rounded-md px-2.5 font-semibold ${verified ? "bg-organisation-mint text-organisation-mint-ink" : "bg-brand-warm-surface text-brand-gold-ink"}`}>
              <span aria-hidden="true" className={`size-2 rounded-full ${verified ? "bg-organisation-mint-ink" : "bg-brand-gold-ink"}`} />
              {verified ? "Verified" : "Unverified"}
            </span>
          </li>
        ))}
      </ul>
      {!lawyers.length ? <p className="py-6 text-sm text-organisation-muted">{unavailable ? "Lawyer workload unavailable." : "No lawyer accounts yet."}</p> : null}
    </section>
  );
}

function NeedsAttentionSection({ items, unavailable }: { items: OrganisationOverview["attention"]; unavailable: boolean }) {
  return (
    <section aria-labelledby="attention-title" className="dashboard-typography rounded-[10px] border border-organisation-line bg-organisation-surface p-5 sm:p-6">
      <div className="mb-3 flex items-center justify-between gap-4">
        <h2 id="attention-title" className="dashboard-type-section-title font-heading font-bold leading-tight tracking-[-0.025em] text-organisation-ink">Needs attention</h2>
        <Link href="/organisation/cases" className="dashboard-type-label inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-md px-1 font-medium text-brand-interactive outline-none hover:text-brand-primary-dark focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
          View all <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      <ul>
        {items.map((item) => {
          const Icon = item.reason === "high_priority_unassigned" ? CircleAlert : FileText;
          return (
            <li key={item.case_id} className="flex min-h-[72px] items-center gap-4 border-b border-organisation-line py-3 last:border-b-0 last:pb-0">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-blue-surface text-brand-primary"><Icon aria-hidden="true" className="size-5" /></span>
              <div className="min-w-0 flex-1"><Link href={caseDetailHref(item.case_id)} className="dashboard-type-data font-medium leading-5 text-brand-primary underline underline-offset-4">{attentionTitles[item.reason]}</Link><p className="dashboard-type-data mt-0.5 text-organisation-muted">{item.case_no}</p></div>
              <time dateTime={item.updated_at} title="Case last updated" className="dashboard-type-meta text-right text-organisation-muted">{dateLabel(item.updated_at)}</time>
            </li>
          );
        })}
      </ul>
      {!items.length ? <p className="py-4 text-sm text-organisation-muted">{unavailable ? "Attention items unavailable." : "No flagged items."}</p> : null}
    </section>
  );
}

export function OrganisationOverviewSection({ initialOverview, initialError }: { initialOverview: OrganisationOverview | null; initialError: string | null }) {
  const reducedMotion = useReducedMotion();
  const query = useQuery({
    queryKey: ["organisation", "overview"],
    queryFn: async ({ signal }) => overviewSchema.parse(await browserApiRequest("/api/organisation/dashboard", { signal })),
    initialData: initialOverview ?? undefined, staleTime: 0, refetchInterval: 15_000, refetchOnWindowFocus: "always",
  });
  const failure = query.error;
  const denied = failure instanceof ApiError && [401, 403].includes(failure.status);
  const data = denied ? null : query.data ?? null;
  const error = denied
    ? failure.status === 401 ? "Please sign in again to view your overview." : "Organization staff access is required."
    : query.isError || (!data && initialError)
      ? "We couldn’t refresh your overview."
      : null;

  return (
    <div className="dashboard-typography mx-auto w-full max-w-[1440px] px-5 py-7 sm:px-7 sm:py-8 lg:px-7 lg:py-8 xl:px-8">
      <motion.div {...organisationEntrance("content", 0.06, reducedMotion)}>
        <OverviewHeader generatedAt={data?.generated_at ?? null} onRefresh={() => void query.refetch()} refreshing={query.isFetching} />
      </motion.div>
      {error ? <p role="alert" className="mb-4 rounded-lg border border-destructive p-4 text-destructive">{error} {data ? "Showing the last successful update." : "Refresh overview to try again."}</p> : null}
      <motion.div {...organisationEntrance("content", 0.1, reducedMotion)}>
        <SummaryStatsSection counts={data?.counts ?? null} />
        <IntakeActivitySection counts={data?.counts ?? null} />
      </motion.div>
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(360px,1fr)]">
        <motion.div {...organisationEntrance("content", 0.14, reducedMotion)}>
          <CasesAwaitingAssignmentSection cases={data?.awaiting_cases ?? []} unavailable={!data} />
        </motion.div>
        <div className="grid items-start gap-4">
          <motion.div {...organisationEntrance("content", 0.18, reducedMotion)}>
            <LawyerWorkloadSection lawyers={data?.lawyer_workload ?? []} unavailable={!data} />
          </motion.div>
          <motion.div {...organisationEntrance("content", 0.22, reducedMotion)}>
            <NeedsAttentionSection items={data?.attention ?? []} unavailable={!data} />
          </motion.div>
        </div>
      </div>
    </div>
  );
}
