import { z } from "zod";

const summaryStatus = z.enum(["ready", "generating", "human_review_only", "not_ready", "unavailable"]);

export const caseSnapshotSchema = z.object({
  case_snapshot: z.string().max(240).nullish(),
  summary_status: summaryStatus.optional(),
});

export type CaseSnapshot = z.infer<typeof caseSnapshotSchema>;

export function summaryStatusText(status?: z.infer<typeof summaryStatus>) {
  if (status === "generating") return "Preparing AI draft…";
  if (status === "human_review_only") return "Human review only.";
  return "No current AI draft available.";
}

export function snapshotText(record: CaseSnapshot) {
  return record.summary_status === "ready" && record.case_snapshot
    ? `AI draft: ${record.case_snapshot}`
    : summaryStatusText(record.summary_status);
}
