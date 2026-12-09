import { z } from "zod";

import { caseDocumentSchema } from "@/features/documents/schemas";
import { evidenceSchema } from "@/features/evidence/schemas";
import { testimonySchema } from "@/features/testimony/schemas";
import { dateTimeSchema, uuidSchema } from "@/lib/api/schemas";

export const caseStatusSchema = z.enum([
  "draft",
  "submitted",
  "under_review",
  "lawyer_assigned",
  "evidence_verified",
  "court_ready",
  "closed",
]);

export const caseSchema = z.object({
  id: uuidSchema,
  case_no: z.string(),
  submitted_at: dateTimeSchema.nullable().optional(),
  status: caseStatusSchema,
  transcription_status: z.enum(["pending", "ready", "failed"]).nullable().optional(),
  lawyer_sharing_allowed: z.boolean().optional().default(false),
  action_needed: z.boolean().optional().default(false),
  case_hash: z.string().nullable().optional(),
  audit_logs: z.array(z.record(z.string(), z.unknown())).optional().default([]),
  user_id: uuidSchema.nullable().optional(),
  testimonies: z.array(testimonySchema).optional().default([]),
  evidences: z.array(evidenceSchema).optional().default([]),
  documents: z.array(caseDocumentSchema).optional().default([]),
  date_added: dateTimeSchema,
  last_updated: dateTimeSchema,
});

export const caseListSchema = z.array(caseSchema);

export const createCaseInputSchema = z.object({
  media: z.instanceof(File),
  platform: z.string().trim().min(1).max(255),
  date: dateTimeSchema,
  text: z.string().optional(),
  additional_context: z.string().optional(),
});

export const deleteCaseInputSchema = z.object({
  otp: z.string().trim().min(4).max(10),
});

export const deleteCaseInitiationSchema = z.object({
  message: z.string(),
  case_id: uuidSchema,
  case_no: z.string(),
  submitted_at: dateTimeSchema.nullable().optional(),
  expires_in_minutes: z.number().int(),
  target_email: z.string(),
});

export const deleteCaseConfirmationSchema = z.object({
  message: z.string(),
  case_id: uuidSchema,
  case_no: z.string(),
  submitted_at: dateTimeSchema.nullable().optional(),
});
