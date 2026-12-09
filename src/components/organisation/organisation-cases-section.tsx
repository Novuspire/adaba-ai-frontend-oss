"use client";

import { ChevronDown } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { CaseIssueSummary, caseIssue, PriorityBadge, StatusBadge } from "./case-display";
import { organisationEntrance } from "./motion-config";
import { Button } from "@/components/ui/button";
import { caseDetailHref, caseListHref, type CaseListInput } from "@/features/organisation-cases/paths";
import type { CaseFilter, CaseRecord, CasesPage } from "@/features/organisation-cases/schemas";
import { formatCaseSubmission } from "@/lib/case-submission-date";

const FILTERS: { id: CaseFilter; label: string }[] = [
  { id: "all", label: "All cases" },
  { id: "unassigned", label: "Unassigned" },
  { id: "assigned", label: "Assigned" },
  { id: "in-progress", label: "In progress" },
  { id: "court-ready", label: "Court ready" },
  { id: "closed", label: "Closed" },
];

function CasesHeader() {
  return (
    <header className="mb-5 flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
      <div className="max-w-3xl">
        <h1 className="dashboard-type-page-title font-heading font-bold leading-tight tracking-[-0.03em] text-organisation-ink">Cases</h1>
        <p className="dashboard-type-body mt-1.5 leading-6 text-organisation-muted">
          Assign lawyers, monitor progress, and oversee each case from intake to closure.
        </p>
      </div>
      <div className="dashboard-type-label ml-auto pt-0.5 text-right leading-6 text-organisation-muted">
        <p>{new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" }).format(new Date())}</p>
        <p className="mt-1 font-heading italic text-brand-interactive">People first.<br />Progress together.</p>
        <span aria-hidden="true" className="ml-auto mt-2 block h-0.5 w-12 bg-brand-gold-soft" />
      </div>
    </header>
  );
}

function CasesFilterBar({
  activeFilter,
  counts,
  onFilterChange,
}: {
  activeFilter: CaseFilter;
  counts: Record<string, number>;
  onFilterChange: (filter: CaseFilter) => void;
}) {
  return (
    <div className="mb-4 -mx-1 overflow-x-auto px-1 pb-1">
      <div role="group" aria-label="Filter cases" className="flex min-w-max gap-2">
        {FILTERS.map((filter) => {
          const count = counts[filter.id] ?? 0;
          const selected = activeFilter === filter.id;
          return (
            <button
              key={filter.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onFilterChange(filter.id)}
              className={`dashboard-type-label min-h-10 rounded-md border px-3.5 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${selected ? "border-brand-blue-surface bg-brand-blue-surface text-organisation-ink" : "border-organisation-line bg-organisation-surface text-organisation-muted hover:border-brand-interactive/40 hover:text-organisation-ink"}`}
            >
              {filter.label} ({count})
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CasesList({
  cases,
  sortOrder,
  onSortChange,
  input,
}: {
  cases: CaseRecord[];
  sortOrder: "newest" | "oldest";
  onSortChange: (value: "newest" | "oldest") => void;
  input: CaseListInput;
}) {
  const columns = "grid w-full grid-cols-[154px_minmax(130px,1fr)_minmax(220px,1.8fr)_minmax(140px,1fr)_100px_100px] items-center gap-3";

  return (
    <section aria-labelledby="case-list-title" className="min-w-0 overflow-hidden rounded-[10px] border border-organisation-line bg-organisation-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-3 pt-4 sm:px-5">
        <h2 id="case-list-title" className="dashboard-type-section-title font-heading font-bold tracking-[-0.025em] text-organisation-ink">
          Cases ({cases.length})
        </h2>
        <label className="relative inline-flex min-h-9 items-center">
          <span className="sr-only">Sort cases</span>
          <select
            value={sortOrder}
            onChange={(event) => onSortChange(event.target.value as "newest" | "oldest")}
            className="dashboard-type-label h-9 appearance-none rounded-md border border-organisation-line bg-organisation-surface py-1 pl-3 pr-9 font-medium text-organisation-muted outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
          <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 size-4 text-organisation-muted" />
        </label>
      </div>
      <div role="region" aria-label="Cases table, scroll horizontally to see all columns" tabIndex={0} className="mx-3 min-w-0 overflow-x-auto overscroll-x-contain pb-3 focus-visible:outline-2 focus-visible:outline-ring sm:mx-4">
        <div className="w-full min-w-[920px]">
          <div aria-hidden="true" className={`${columns} dashboard-type-meta border-b border-organisation-line px-2 pb-3 font-medium text-organisation-muted`}>
            {["Case ID", "Survivor (alias)", "Issue summary", "Lawyer", "Status", "Priority"].map((heading) => (
              <span key={heading}>{heading}</span>
            ))}
          </div>
          <ul aria-label="Case results">
            {cases.length ? cases.map((caseItem) => {
              const submitted = formatCaseSubmission(caseItem.submitted_at);
              const submissionLabel = caseItem.submitted_at ? `submitted ${submitted.date}` : "submission date unavailable";
              const issue = caseIssue(caseItem);
              const lawyer = caseItem.lawyer ?? "Unassigned";
              return (
                <li key={caseItem.id} className="border-b border-organisation-line last:border-b-0">
                  <Link
                    href={caseDetailHref(caseItem.id, input)}
                    prefetch={false}
                    aria-label={`View case ${caseItem.case_no}, ${caseItem.alias}, ${issue}, ${submissionLabel}`}
                    className={`${columns} rounded-md px-2 py-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interactive focus-visible:ring-inset hover:bg-organisation-canvas`}
                  >
                    <span className="min-w-0">
                      <span className="dashboard-type-data block font-heading font-semibold text-brand-primary underline decoration-brand-interactive/50 underline-offset-4">{caseItem.case_no}</span>
                      <span className="dashboard-type-meta mt-0.5 block leading-4 text-organisation-muted">
                        {caseItem.submitted_at ? <>Submitted <time dateTime={caseItem.submitted_at}>{submitted.date}</time></> : "Submission date unavailable"}
                      </span>
                    </span>
                    <span title={caseItem.alias} className="dashboard-type-data min-w-0 truncate font-medium text-organisation-ink">{caseItem.alias}</span>
                    <CaseIssueSummary record={caseItem} />
                    <span title={lawyer} className="dashboard-type-data min-w-0 truncate text-organisation-muted">{lawyer}</span>
                    <StatusBadge status={caseItem.status_label} />
                    <PriorityBadge priority={caseItem.priority ?? "Not reviewed"} compact />
                  </Link>
                </li>
              );
            }) : (
              <li className="dashboard-type-body list-none px-3 py-8 text-center text-organisation-muted">No cases match this filter.</li>
            )}
          </ul>
        </div>
      </div>
    </section>
  );
}

type Props = { page: CasesPage | null; error: string | null; input: CaseListInput };
export function OrganisationCasesSection({ page, error, input }: Props) {
  const reducedMotion = useReducedMotion(), router = useRouter();
  const [pending, startTransition] = useTransition();
  function navigate(change: Partial<CaseListInput>) {
    startTransition(() => router.push(caseListHref({ ...input, ...change })));
  }
  return <div className="dashboard-typography mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 sm:py-6 lg:px-7 lg:py-7 xl:px-8" aria-busy={pending}>
    <motion.div {...organisationEntrance("content", 0.06, reducedMotion)}>
      <CasesHeader />
      <Button variant="soft-outline" className="mb-4" disabled={pending} onClick={() => startTransition(() => router.refresh())}>Reload cases</Button>
      {error ? <p role="alert" className="rounded-lg border border-organisation-line bg-organisation-surface p-5">{error}</p> : <>
        <CasesFilterBar activeFilter={input.filter} counts={page?.counts ?? {}} onFilterChange={(filter) => navigate({ filter, offset: 0 })} />
        <CasesList cases={page?.items ?? []} input={input} sortOrder={input.sort} onSortChange={(sort) => navigate({ sort, offset: 0 })} />
        <nav aria-label="Case list pages" className="mt-4 flex flex-wrap items-center gap-3">
          <Button variant="soft-outline" disabled={pending || input.offset === 0} onClick={() => navigate({ offset: Math.max(0, input.offset - input.limit) })}>Previous</Button>
          <span className="text-sm text-organisation-muted">{page?.total ? `${input.offset + 1}–${Math.min(input.offset + input.limit, page.total)} of ${page.total}` : "0 cases"}</span>
          <Button variant="soft-outline" disabled={pending || input.offset + input.limit >= (page?.total ?? 0)} onClick={() => navigate({ offset: input.offset + input.limit })}>Next</Button>
        </nav>
      </>}
    </motion.div>
  </div>;
}
