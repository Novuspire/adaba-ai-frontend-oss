import { z } from "zod";
import { uuidSchema } from "@/lib/api/schemas";
import { caseSnapshotSchema } from "@/features/cases/narrative";
const activity = z.object({ title: z.string(), description: z.string(), at: z.string().nullable() });
export const caseFilter = z.enum(["all", "unassigned", "assigned", "in-progress", "court-ready", "closed"]);
export const organisationCase = caseSnapshotSchema.extend({
  id: uuidSchema, case_no: z.string(), alias: z.string(), survivor_alias: z.string().nullable(), issue_type: z.string().nullable(), suggested_issue: z.string().nullable(),
  summary: z.string().nullable(), summary_origin: z.enum(["assessment", "reported_story"]).nullable(), submitted_at: z.string().nullable(),
  created_at: z.string(), updated_at: z.string(), assigned_lawyer_id: uuidSchema.nullable(), lawyer: z.string().nullable(),
  status: z.string(), status_label: z.enum(["New", "Assigned", "In progress", "Court ready", "Closed"]),
  priority: z.enum(["High", "Medium", "Low"]).nullable(), evidence_count: z.number(), testimony_received: z.boolean(),
  latest_update: activity, activities: z.array(activity), lawyer_sharing_allowed: z.boolean(), consent_recorded: z.boolean(),
  assessment_context: z.object({ jurisdictions: z.array(z.string()).optional(), jurisdiction_status: z.string().optional(),
    output_language: z.string().optional(), report_language: z.string().optional() }).passthrough(), assessment_status: z.string(),
});
export const casesPageSchema = z.object({ items: z.array(organisationCase), counts: z.record(z.string(), z.number()), total: z.number(), limit: z.number(), offset: z.number() });
export const optionsSchema = z.object({ lawyers: z.array(z.object({ id: uuidSchema, name: z.string() })),
  jurisdictions: z.array(z.string()), library_id: z.string(), library_version: z.string(), fictional_pilot: z.boolean() });
export const listInput = z.object({ filter: caseFilter.default("all"), sort: z.enum(["newest", "oldest"]).default("newest"),
  offset: z.coerce.number().int().min(0).default(0), limit: z.coerce.number().int().min(1).max(100).default(25) });
export const intakeInput = z.object({ expected_updated_at: z.string().datetime({ offset: true }),
  survivor_alias: z.string().trim().max(120).nullable().optional(), issue_type: z.string().trim().max(150).nullable(), priority: z.enum(["High", "Medium", "Low"]).nullable() }).strict();
export const assignmentInput = z.object({ lawyer_id: uuidSchema, expected_lawyer_id: uuidSchema.nullable() }).strict();
export const contextInput = z.object({ jurisdiction: z.string().max(100).nullable(),
  output_language: z.string().regex(/^[a-zA-Z]{2,8}(?:-[a-zA-Z0-9]{1,8})*$/).max(35),
  report_language: z.string().regex(/^[a-zA-Z]{2,8}(?:-[a-zA-Z0-9]{1,8})*$/).max(35) }).strict();
export type CaseRecord = z.infer<typeof organisationCase>;
export type CaseOptions = z.infer<typeof optionsSchema>;
export type CasesPage = z.infer<typeof casesPageSchema>;
export type CaseFilter = z.infer<typeof caseFilter>;
