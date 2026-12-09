import type { LawyerCaseRecord } from "@/components/legal/lawyer-cases-data";
import type { LawyerDashboardData } from "@/components/legal/lawyer-dashboard-data";
import type { LegalDetail, LegalSummary } from "./schemas";
import type { z } from "zod";
import { dashboardSchema } from "./schemas";
import { snapshotText } from "@/features/cases/narrative";
function date(value: string | null) { return value ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" }).format(new Date(value)) : "Not recorded"; }
export function caseForUi(item: LegalSummary, detail?: LegalDetail | null): LawyerCaseRecord {
  const result = detail?.assessment.status === "complete" ? detail.assessment.assessment?.result : undefined;
  const reviewed = detail?.assignment_reviewed ?? item.assignment_reviewed;
  const confirmed = Boolean(detail?.reviews.case_summary?.by_current_user && detail.reviews.case_summary.decision === "reviewed");
  const evidenceVerified = item.status === "evidence_verified" || item.status === "court_ready";
  const affidavitReviewed = detail?.affidavit_finalised || detail?.reviews.affidavit?.decision === "reviewed";
  const steps = [reviewed, confirmed || item.triage_reviewed, evidenceVerified, Boolean(affidavitReviewed), item.status === "court_ready", item.status === "closed"];
  const status = item.priority === "High" ? "high-priority" : item.has_unread ? "awaiting-response" : item.draft_ready ? "draft-ready" : "needs-review";
  const pendingActions = [
    reviewed && !confirmed && result && !detail?.closed ? "Review case assessment" : null,
    item.evidence_count && !evidenceVerified && item.status !== "closed" ? "Review evidence" : null,
    result?.case_preparation?.affidavit.rendered_text && detail?.reviews.affidavit?.decision !== "reviewed" ? "Review draft affidavit" : null].filter((value): value is string => Boolean(value));
  return { id: item.id, caseNumber: item.case_no, alias: item.alias, initials: item.alias.split(/\s+/).slice(0, 2).map((word) => word[0]).join(""),
    summary: item.reviewed_issue ? `Reviewed: ${item.reviewed_issue}` : item.issue_type ?? (item.suggested_issue ? `Suggested: ${item.suggested_issue}` : "Awaiting review"),
    status, statusLabel: item.status === "closed" ? "Closed" : item.priority === "High" ? "High priority" : item.has_unread ? "Awaiting response" : item.draft_ready ? "Draft available" : "Needs review",
    priority: item.priority === "High" ? "high" : item.priority ? "standard" : "unreviewed",
    lastActivityLabel: date(item.latest_update.at), lastActivityHours: item.latest_update.at ? Math.max(0, (Date.now() - Date.parse(item.latest_update.at)) / 3_600_000) : Number.MAX_SAFE_INTEGER,
    reportedOn: item.submitted_at, stage: steps.filter(Boolean).length, progress: steps,
    evidenceCount: item.evidence_count, latestMessage: date(detail?.messages.at(-1)?.at ?? null),
    conduct: detail?.reviews.case_summary?.reviewed_violations?.map(entry => entry.category) ?? result?.possible_violations.map((entry) => entry.category) ?? [], confidence: null,
    pendingActions, testimonyState: item.testimony_received ? "Testimony received" : "No testimony supplied",
    messagePreview: detail?.messages.at(-1)?.text ?? "No messages in conversations available to your account.",
    draftName: result?.case_preparation?.affidavit.rendered_text ? `Draft affidavit — Case ${item.case_no}` : "No draft document available",
    description: snapshotText(item),
    detail: detail ?? undefined,
    timeline: result?.timeline.map((event, index) => ({ id: String(index), dateLabel: event.reported_time ?? "Time unknown", title: "Reported event", description: event.text,
      status: "complete", source: "generated", attachments: [] })) ?? [],
  };
}
export function dashboardForUi(data: z.infer<typeof dashboardSchema>): LawyerDashboardData {
  return { attentionTotal: data.attention_total, generatedAt: data.generated_at, metrics: [
    { id: "active-cases", label: "Active Cases", value: data.active, detail: "Currently in your care", icon: "folder", tone: "neutral" },
    { id: "high-priority", label: "High Priority", value: data.high_priority, detail: "Staff-reviewed priority", icon: "priority", tone: "urgent" },
    { id: "pending-review", label: "Pending Review", value: data.pending_review, detail: "Cases needing review", icon: "document", tone: "neutral" },
    { id: "unread-messages", label: "Unread Messages", value: data.unread_messages, detail: "In your case conversations", icon: "message", tone: "neutral" },
  ], attentionCases: data.attention.map((item) => ({ id: item.case_no, caseId: item.id, summary: snapshotText(item),
    issue: item.reviewed_issue ? `Reviewed: ${item.reviewed_issue}` : item.issue_type ?? (item.suggested_issue ? `Suggested: ${item.suggested_issue}` : null),
    status: item.priority === "High" ? "High priority" : item.has_unread ? "New survivor message" : "Needs review", statusTone: item.priority === "High" ? "urgent" : item.has_unread ? "message" : "review", lastActivity: date(item.latest_update.at), action: "Review now" })),
    focusTasks: [{ id: "evidence", label: "Review evidence", count: data.evidence_pending, icon: "document" },
      { id: "affidavits", label: "Review draft affidavits", count: data.drafts_pending, icon: "pencil" },
      { id: "messages", label: "Respond to survivor messages", count: data.unread_messages, icon: "message" },
      { id: "triage", label: "Review case assessments", count: data.assessments_pending, icon: "check" }],
    recentActivity: data.activities.map((activity) => ({ id: activity.id, caseId: activity.case_id, description: activity.description, occurredAt: activity.at, icon: "document", tone: "blue" })),
  };
}
