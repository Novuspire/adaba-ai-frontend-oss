import { z } from "zod";
import { dateTimeSchema, uuidSchema } from "@/lib/api/schemas";

export const CONSENT_VERSION = "2026-11-27-v3";
export const savedConsentChoicesSchema = z.object({
  aiTimelineProcessing: z.boolean(),
  aiCaseAssessment: z.boolean(),
});

export type SavedConsentChoices = z.infer<typeof savedConsentChoicesSchema>;

export const consentAcceptanceSchema = z.object({
  version: z.literal(CONSENT_VERSION),
  encryptedStorage: z.literal(true),
  caseId: uuidSchema,
  editBeforeSubmission: z.literal(true),
  legalSupportSharing: z.literal(true),
  aiTimelineProcessing: z.boolean(),
  aiCaseAssessment: z.boolean(),
}).strict();

export const consentReceiptSchema = z.object({
  id: uuidSchema,
  version: z.literal(CONSENT_VERSION),
  date_added: dateTimeSchema,
});
