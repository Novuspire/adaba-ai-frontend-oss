import { AlertCircle } from "lucide-react";
import type { CaseRecord } from "@/features/organisation-cases/schemas";
import { snapshotText } from "@/features/cases/narrative";

type CaseStatus = CaseRecord["status_label"];
type CasePriority = NonNullable<CaseRecord["priority"]> | "Not reviewed";

export function caseIssue(record: CaseRecord) {
  return record.issue_type ?? (record.suggested_issue ? `Suggested: ${record.suggested_issue}` : "Issue type awaiting staff review");
}

export function CaseIssueSummary({ record }: { record: Pick<CaseRecord, "issue_type" | "suggested_issue" | "case_snapshot" | "summary_status"> }) {
  const issue = record.issue_type || (record.suggested_issue ? `Suggested: ${record.suggested_issue}` : null);
  return (
    <div className="dashboard-type-data min-w-0 space-y-0.5 break-words leading-5 text-organisation-muted">
      {issue ? <span className="block font-medium text-organisation-ink">{issue}</span> : null}
      <span className="line-clamp-2">{snapshotText(record)}</span>
    </div>
  );
}

function statusStyle(status: CaseStatus) {
  if (status === "New") return "bg-brand-blue-surface text-brand-primary";
  if (status === "In progress") return "bg-organisation-mint text-organisation-mint-ink";
  if (status === "Court ready") return "bg-brand-primary/10 text-brand-primary-dark";
  return "bg-muted text-organisation-muted";
}

function priorityStyle(priority: CasePriority) {
  if (priority === "High") return "bg-emergency/10 text-emergency";
  if (priority === "Medium") return "bg-brand-warm-surface text-brand-gold-ink";
  return priority === "Not reviewed" ? "bg-muted text-organisation-muted" : "bg-organisation-mint text-organisation-mint-ink";
}

export function StatusBadge({ status }: { status: CaseStatus }) {
  return (
    <span className={`dashboard-type-meta inline-flex min-h-8 items-center rounded-md px-2.5 font-semibold ${statusStyle(status)}`}>
      {status}
    </span>
  );
}

export function PriorityBadge({ priority, compact = false }: { priority: CasePriority; compact?: boolean }) {
  return (
    <span className={`dashboard-type-meta inline-flex min-h-8 items-center gap-1.5 rounded-md px-2.5 font-semibold ${priorityStyle(priority)}`}>
      {priority === "High" ? <AlertCircle aria-hidden="true" className="size-3.5" /> : null}
      {compact ? priority : priority === "Not reviewed" ? "Priority not reviewed" : `${priority} priority`}
    </span>
  );
}
