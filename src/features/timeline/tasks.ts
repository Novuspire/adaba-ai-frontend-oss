import { z } from "zod";
export const pendingReportTasks = z.array(z.object({
  id: z.string(), case_id: z.uuid(), case_no: z.string(), kind: z.literal("timeline"),
  label: z.string(), deferred_at: z.string(), case_status: z.string(),
}));
