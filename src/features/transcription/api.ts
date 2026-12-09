import { z } from "zod";
import { browserApiRequest } from "@/lib/api/browser";
import { storySchema } from "@/features/story/schema";

export const recordingSchema = z.object({
  id: z.string().uuid(), case_id: z.string().uuid().nullable(),
  status: z.enum(["uploading", "queued", "processing", "ready", "failed", "applied"]),
  confidence: z.number().nullable().optional(),
  transcript: z.string().nullable(), href: z.string(), created_at: z.string(),
  ready_at: z.string().nullable(), can_retry: z.boolean(), message: z.string(),
  sections: z.array(z.object({ id: z.string().uuid(), index: z.number().int() })),
});
export type SavedRecording = z.infer<typeof recordingSchema>;
export const savedRecordingSchema = recordingSchema.extend({ story_version: z.number().int() });
export type SavedRecordingReceipt = z.infer<typeof savedRecordingSchema>;
export const recordingsKey = (caseId?: string) => ["saved-recordings", caseId ?? "all"];
export async function getRecordings(caseId?: string, signal?: AbortSignal) {
  const result = await browserApiRequest("/api/transcriptions/recordings" + (caseId ? "?case_id=" + caseId : ""), { signal });
  return z.object({ items: z.array(recordingSchema) }).parse(result).items;
}
export const appliedTranscriptSchema = z.object({ recording: recordingSchema, story: storySchema });
