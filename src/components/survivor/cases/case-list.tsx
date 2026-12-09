import { PendingReportTasks } from "../pending-report-tasks";
import Link from "next/link";
import { SubmitDraftReport } from "./submit-draft-report";
import { NewIndicator, isRecentItem } from "@/components/ui/new-indicator";
import { ArrowRightIcon, WarningCircleIcon } from "@phosphor-icons/react/dist/ssr";

import { CaseProgress } from "@/components/survivor/cases/case-progress";
import type { CaseListItem, CaseListStatus } from "@/components/survivor/cases/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const labels: Record<CaseListStatus, string> = { draft: "Draft", submitted: "Submitted", lawyer_assigned: "Lawyer assigned", under_review: "Under Review", evidence_verified: "Evidence Verified", court_ready: "Court Ready", action_needed: "Action needed", closed: "Closed" };

function submittedDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
}

export function CaseList({ cases }: { cases: CaseListItem[] }) {
  const latestDraft = cases.filter(item => item.status === "draft").toSorted((a, b) => (b.savedAt ?? b.submittedAt).localeCompare(a.savedAt ?? a.submittedAt))[0]?.id;
  const latestAssignment = cases.filter(item => (item.progressStatus ?? item.status) === "lawyer_assigned").toSorted((a, b) => (b.updatedAt ?? b.submittedAt).localeCompare(a.updatedAt ?? a.submittedAt))[0];
  return <><PendingReportTasks /><ul className="flex flex-col gap-5">{cases.map((item) => { const attention = item.status === "action_needed"; const newLabel = item.id === latestDraft && isRecentItem(item.savedAt ?? item.submittedAt) ? "New draft" : item.id === latestAssignment?.id && isRecentItem(item.updatedAt ?? item.submittedAt) ? "New assignment" : null; return <li key={item.id}><Card className={cn("gap-0 py-0 shadow-none ring-border", attention && "ring-brand-gold-soft", newLabel && "bg-brand-blue-surface/30")}><CardContent className="grid gap-6 p-6 xl:grid-cols-[270px_minmax(0,1fr)_130px] xl:items-center">
    <div><div className="flex flex-wrap items-center gap-2"><Badge variant="secondary" className="rounded-md font-mono text-xs text-brand-primary">CASE #{item.caseNumber}</Badge><Badge variant="outline" className={cn("text-xs text-brand-primary", item.status === "closed" && "border-success/25 bg-success/10 text-success", attention && "border-brand-gold-soft bg-brand-warm-surface text-brand-gold-ink")}>{attention ? <WarningCircleIcon data-icon="inline-start" aria-hidden="true" /> : null}{labels[item.status]}</Badge>{newLabel ? <NewIndicator label={newLabel} /> : null}</div><p className="mt-2 text-xs text-muted-foreground">{item.dateLabel ?? "Submitted"} {item.savedAt ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(item.savedAt)) : submittedDate(item.submittedAt)}</p></div>
    <div className="min-w-0 overflow-x-auto pb-1"><CaseProgress status={item.progressStatus ?? item.status} /><p className="mt-4 line-clamp-2 text-sm text-muted-foreground">{item.description}</p></div>
    <div className="flex flex-wrap gap-2 xl:flex-col">{item.status === "draft" ? <SubmitDraftReport caseId={item.id} /> : null}<Button render={<Link href={item.status === "draft" ? `/survivor/reports/new/testimony?caseId=${item.id}` : `/survivor/cases/${item.id}${attention ? "?tab=messages" : ""}`} />} nativeButton={false} variant="ghost" className={cn("justify-between", attention && "text-brand-gold-ink hover:text-brand-gold-ink")}>{item.status === "draft" ? "Continue draft" : attention ? "Review request" : "View case"}<ArrowRightIcon data-icon="inline-end" aria-hidden="true" /></Button></div>
  </CardContent></Card></li>; })}</ul></>;
}
