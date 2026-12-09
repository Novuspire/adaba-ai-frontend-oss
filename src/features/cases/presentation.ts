import type { Case } from "@/features/cases/types";
import type { CaseDetail, CaseListItem } from "@/components/survivor/cases/types";
const reportStatusLabels = { draft: "Draft", submitted: "Submitted", under_review: "Under review", lawyer_assigned: "Lawyer assigned", evidence_verified: "Evidence verified", court_ready: "Court ready", closed: "Closed" };

export function survivorStatus(report: Case, advisorName?: string | null) {
  if (report.status === "draft") return "Draft · Only saved";
  if (report.status === "closed") return "Case closed";
  if (report.status === "court_ready") return "Your case is court ready. Your lawyer will explain the next legal step.";
  if (report.status === "evidence_verified") return "Your submitted evidence has been reviewed by your lawyer.";
  if (report.status === "under_review") return "Your legal team is reviewing your report.";
  if (!report.lawyer_sharing_allowed) return "Saved · Sharing paused";
  if (advisorName) return `Assigned to ${advisorName}`;
  if (["lawyer_assigned", "evidence_verified", "court_ready"].includes(report.status)) return "Lawyer assigned";
  return "Received by the organization · Awaiting a lawyer";
}

export function toCaseListItem(report: Case): CaseListItem {
  return { id: report.id, caseNumber: report.case_no,
    status: report.action_needed && report.status !== "draft" && report.status !== "closed" ? "action_needed" : report.status,
    progressStatus: report.status, dateLabel: report.status === "draft" ? "Saved" : report.submitted_at ? "Submitted" : "Created",
    submittedAt: (report.submitted_at ?? report.date_added).slice(0, 10),
    updatedAt: report.last_updated,
    savedAt: report.status === "draft" ? report.last_updated : undefined,
    description: report.status === "draft" && report.transcription_status ? ({pending: "Your recording is saved. Transcription in progress.", ready: "Your transcript is ready to review in My Testimony.", failed: "Your recording is saved. Open your draft to check transcription."}[report.transcription_status]) : `${survivorStatus(report).replace(/\.$/, "")}. ${report.evidences.length} evidence ${report.evidences.length === 1 ? "item" : "items"} saved.${report.action_needed ? " Your legal team needs your attention." : ""}` };
}
function latestProgressMessage(report: Case) {
  const event = [...report.audit_logs].reverse().find(item => item.action === "case_progress_updated" && typeof item.public_message === "string");
  return typeof event?.public_message === "string" ? event.public_message : undefined;
}
export function toCaseDetail(report: Case, advisorName?: string | null, submittedAt?: string | null): CaseDetail {
  const name = advisorName === null ? "Not assigned yet" : advisorName ?? (report.status === "lawyer_assigned" || ["evidence_verified", "court_ready"].includes(report.status) ? "Assigned lawyer" : "Not assigned yet");
  return { ...toCaseListItem(report), description: `${survivorStatus(report, advisorName).replace(/\.$/, "")}. ${report.evidences.length} evidence ${report.evidences.length === 1 ? "item" : "items"} saved.`, submittedAt: (submittedAt ?? report.submitted_at ?? report.date_added).slice(0, 10),
    advisor: { name, initials: name === "Not assigned yet" ? "—" : name.split(/\s+/).map(part => part[0]).slice(0,2).join("").toUpperCase() },
    latestUpdate: latestProgressMessage(report) ?? `Case status: ${reportStatusLabels[report.status]}.`, latestUpdateAt: report.last_updated,
    nextSteps: report.status === "draft" ? "Continue your draft when you are ready. It has not been submitted." : report.status === "closed" ? "This case is closed. You can still view its saved records." : report.action_needed ? latestProgressMessage(report) ?? "Check your messages for requests from your legal team." : ["submitted", "under_review"].includes(report.status) ? "Your organization will review your report and assign a lawyer." : !report.lawyer_sharing_allowed ? "Review your sharing preferences to enable support from your lawyer." : report.status === "evidence_verified" ? "Your lawyer will prepare the case documents and discuss the next steps with you." : report.status === "court_ready" ? "Your case is ready for the next legal step. Your lawyer will explain what to expect." : "Your assigned lawyer will review your report and contact you about next steps." };
}
export function safeWebUrl(value?: string | null) {
  if (!value) return undefined;
  try { return ["https:", "http:"].includes(new URL(value).protocol) ? value : undefined; } catch { return undefined; }
}
export const caseFileUrl = (caseId: string, assetId: string) => `/api/cases/${caseId}/files/${assetId}`;
