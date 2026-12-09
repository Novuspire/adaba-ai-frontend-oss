"use client";

import { ChevronDown, ChevronRight, CircleAlert, ClipboardCheck, Clock3, FileText, Filter, Folder, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { caseForUi } from "@/features/legal-workspace/adapters";
import { legalCaseHref, legalCasesHref, type LegalCasesInput } from "@/features/legal-workspace/navigation";
import type { LegalPage } from "@/features/legal-workspace/schemas";
import { formatCaseSubmission } from "@/lib/case-submission-date";

import type { LawyerCaseFilter, LawyerCaseRecord } from "./lawyer-cases-data";

type SortOrder = LegalCasesInput["sort"];

const caseFilters: { id: LawyerCaseFilter; label: string; icon?: typeof CircleAlert }[] = [
  { id: "all", label: "All Cases" },
  { id: "high-priority", label: "High Priority", icon: CircleAlert },
  { id: "needs-review", label: "Needs Review", icon: FileText },
  { id: "awaiting-response", label: "Awaiting Response", icon: Clock3 },
  { id: "draft-ready", label: "Draft Ready", icon: ClipboardCheck },
];

const statusStyle: Record<LawyerCaseRecord["status"], string> = {
  "high-priority": "bg-rose-50 text-rose-600",
  "needs-review": "bg-purple-50 text-purple-700",
  "awaiting-response": "bg-sky-50 text-sky-700",
  "draft-ready": "bg-emerald-50 text-emerald-700",
};

const avatarStyle: Record<LawyerCaseRecord["status"], string> = {
  "high-priority": "bg-blue-100 text-blue-700",
  "needs-review": "bg-purple-100 text-purple-700",
  "awaiting-response": "bg-emerald-100 text-emerald-700",
  "draft-ready": "bg-amber-100 text-amber-800",
};

function CasesHeader({ total }: { total: number }) {
  return (
    <header className="dashboard-typography mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="dashboard-type-page-title font-heading font-bold leading-tight tracking-[-0.03em] text-foreground">
          My Cases
        </h1>
        <p className="dashboard-type-data mt-1 text-muted-foreground">
          Manage assigned cases, continue reviews, and follow up with survivors.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Badge variant="outline" className="dashboard-type-meta h-8 gap-1.5 rounded-md border-border bg-card px-3 font-semibold text-foreground">
          <Folder aria-hidden="true" className="size-3.5 text-success" />
          {total} active cases
        </Badge>

      </div>
    </header>
  );
}

function FilterToolbar({
  counts,
  activeFilter,
  onFilterChange,
  sortOrder,
  onSortChange,
  caseStatus,
  onCaseStatusChange,
}: {
  counts: Record<string, number>;
  activeFilter: LawyerCaseFilter;
  onFilterChange: (filter: LawyerCaseFilter) => void;
  sortOrder: SortOrder;
  onSortChange: (order: SortOrder) => void;
  caseStatus: LegalCasesInput["case_status"];
  onCaseStatusChange: (status: LegalCasesInput["case_status"]) => void;
}) {
  const [expanded, setExpanded] = useState(caseStatus !== "all");
  return (<>
    <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
      <div className="-mx-1 flex min-w-0 gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label="Filter cases by status">
        {caseFilters.map(({ id, label, icon: Icon }) => {
          const active = activeFilter === id;
          return (
            <Button
              key={id}
              type="button"
              variant={active ? "default" : "soft-outline"}
              size="xs"
              aria-pressed={active}
              onClick={() => onFilterChange(id)}
              className={`dashboard-type-label h-9 ${active ? "bg-brand-primary-dark hover:bg-brand-primary" : "bg-card"}`}
            >
              {Icon ? <Icon aria-hidden="true" className="size-3" /> : null}
              {label}
              {id !== "all" ? <span className="dashboard-type-meta ml-0.5 opacity-75">{counts[id] ?? 0}</span> : null}
            </Button>
          );
        })}
      </div>

      <div className="flex shrink-0 items-center gap-2 self-end xl:self-auto">
        <Button
          type="button"
          variant="soft-outline"
          size="icon-sm"
          aria-label="Additional case filters"
          title="Filter by case stage"
          aria-expanded={expanded}
          onClick={() => setExpanded(value => !value)}
          className="size-8 bg-card"
        >
          <Filter aria-hidden="true" className="size-3.5" />
        </Button>
        <label className="dashboard-type-meta flex h-9 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-muted-foreground">
          <span>Sort:</span>
          <select
            aria-label="Sort cases"
            value={sortOrder}
            onChange={(event) => onSortChange(event.target.value as SortOrder)}
            className="max-w-[138px] cursor-pointer bg-transparent font-medium text-foreground outline-none"
          >
            <option value="recent">Recent activity</option>
            <option value="reported">Reported date</option>
            <option value="priority">Priority</option>
          </select>
          <ChevronDown aria-hidden="true" className="size-3 shrink-0 text-slate-500" />
        </label>
      </div>
    </div>
    {expanded ? <div className="mb-4 flex flex-wrap items-end gap-3 rounded-lg border bg-card p-4"><label className="text-sm font-medium"><span className="mb-2 block">Case stage</span><select aria-label="Case stage" value={caseStatus} onChange={event => onCaseStatusChange(event.target.value as LegalCasesInput["case_status"])} className="min-h-11 rounded-md border bg-card px-3 focus-visible:ring-2 focus-visible:ring-ring">{[["all","All stages"],["submitted","Submitted"],["under_review","Under review"],["lawyer_assigned","Lawyer assigned"],["evidence_verified","Evidence verified"],["court_ready","Court ready"],["closed","Closed"]].map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label><Button variant="outline" onClick={() => onCaseStatusChange("all")}>Clear stage filter</Button></div> : null}
  </>);
}

function CaseList({
  cases,
  input,
  hasAssignedCases,
}: {
  cases: (LawyerCaseRecord & { id: string })[];
  input: LegalCasesInput;
  hasAssignedCases: boolean;
}) {
  return (
    <section aria-labelledby="assigned-cases-heading" className="min-w-0">
      <h2 id="assigned-cases-heading" className="dashboard-type-label mb-2.5 font-heading font-semibold text-foreground">
        Assigned Cases <span className="font-normal text-muted-foreground">({cases.length})</span>
      </h2>
      {cases.length === 0 ? (
        <Card className="flex min-h-48 flex-col items-center justify-center gap-2 border-border p-5 text-center shadow-none ring-0">
          <Search aria-hidden="true" className="size-5 text-muted-foreground" />
          <p className="dashboard-type-label font-heading font-semibold text-foreground">{hasAssignedCases ? "No cases match this view" : "No assigned cases yet"}</p>
          <p className="dashboard-type-meta text-muted-foreground">{hasAssignedCases ? "Change your filters or return to an earlier page." : "Cases assigned to you will appear here."}</p>
        </Card>
      ) : (
        <ul className="grid gap-2">
          {cases.map((caseItem) => (
              <li key={caseItem.id} className="min-w-0">
                <Link
                  href={legalCaseHref(caseItem.id, "overview", input)}
                  prefetch={false}
                  className="group flex min-h-[74px] w-full min-w-0 items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left transition-colors hover:border-brand-interactive/45 hover:bg-brand-blue-surface/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:gap-4 sm:px-5"
                >
                  <span className={`dashboard-type-meta flex size-9 shrink-0 items-center justify-center rounded-full font-heading font-bold ${avatarStyle[caseItem.status]}`}>
                    {caseItem.initials}
                  </span>
                  <span className="grid min-w-0 flex-1 gap-2 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] md:items-center md:gap-4">
                    <span className="min-w-0">
                      <span className="dashboard-type-data block break-words font-heading font-bold text-brand-primary">#{caseItem.caseNumber}</span>
                      <span className="dashboard-type-data block break-words text-foreground">{caseItem.alias}</span>
                    </span>
                    <span className="min-w-0">
                      <span className="dashboard-type-data block break-words text-foreground">{caseItem.summary}</span>
                      <span className="dashboard-type-meta mt-0.5 block text-muted-foreground">
                        {caseItem.reportedOn ? <>Submitted <time dateTime={caseItem.reportedOn}>{formatCaseSubmission(caseItem.reportedOn).date}</time></> : "Submission date unavailable"}
                      </span>
                    </span>
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 md:flex-col md:items-end">
                      <Badge className={`dashboard-type-meta h-auto rounded-full px-2 py-0.5 font-medium ${statusStyle[caseItem.status]}`}>{caseItem.statusLabel}</Badge>
                      <span className="dashboard-type-meta text-muted-foreground">{caseItem.lastActivityLabel}</span>
                    </span>
                  </span>
                  <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none" />
                </Link>
              </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function LawyerCasesSection({ page, input, error }: {
  page: LegalPage | null; error: string | null;
  input: LegalCasesInput;
}) {
  const router = useRouter(), [pending, startTransition] = useTransition();
  const cases = (page?.items ?? []).map((item) => ({ ...caseForUi(item), id: item.id }));
  function navigate(change: Partial<LegalCasesInput>) {
    startTransition(() => router.push(legalCasesHref({ ...input, ...change })));
  }
  return <div className="min-h-full bg-muted/30" aria-busy={pending}><div className="dashboard-typography mx-auto w-full max-w-[1500px] px-4 py-5 sm:px-6 sm:py-6 lg:px-7">
    <CasesHeader total={page?.active_count ?? 0} />
    <Button variant="soft-outline" className="mb-4" disabled={pending} onClick={() => startTransition(() => router.refresh())}>Reload cases</Button>
    {error ? <p role="alert" className="rounded-lg border border-border p-5">{error}</p> : <>
      <FilterToolbar counts={page?.counts ?? {}} activeFilter={input.filter} onFilterChange={(filter) => navigate({ filter, offset: 0 })} sortOrder={input.sort} onSortChange={(sort) => navigate({ sort, offset: 0 })} caseStatus={input.case_status ?? "all"} onCaseStatusChange={(case_status) => navigate({ case_status, offset: 0 })} />
      <CaseList cases={cases} input={input} hasAssignedCases={Boolean(page?.counts.all)} />
      <nav aria-label="Case list pages" className="mt-4 flex items-center gap-3"><Button variant="soft-outline" disabled={pending || input.offset === 0} onClick={() => navigate({ offset: Math.max(0, input.offset - (page?.limit ?? 25)) })}>Previous</Button><span className="text-sm">{page?.total ?? 0} cases</span><Button variant="soft-outline" disabled={pending || input.offset + (page?.limit ?? 25) >= (page?.total ?? 0)} onClick={() => navigate({ offset: input.offset + (page?.limit ?? 25) })}>Next</Button></nav>
    </>}
  </div></div>;
}
