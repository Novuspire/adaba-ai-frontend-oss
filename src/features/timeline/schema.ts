import { z } from "zod";
export const chronologyEvent = z.object({ id: z.string().min(1).max(100), text: z.string().trim().min(1).max(4000), title: z.string().max(200).nullable().optional(), time: z.string().max(100).nullable().optional(), location: z.string().max(200).nullable().optional(), evidence_ids: z.array(z.uuid()).max(30).optional(), reported_time: z.string().max(200).nullable(), order_uncertain: z.boolean().optional(),
  source: z.enum(["ai_suggestion", "survivor"]).optional(), source_excerpt: z.string().max(4000).nullable().optional(),
  recorded_at: z.iso.datetime({ offset: true }).nullable().optional(), time_zone: z.string().max(80).nullable().optional(),
  time_anchor: z.iso.date().nullable().optional(), time_precision: z.enum(["day", "month", "year", "range", "unknown"]).optional(),
  date_start: z.iso.date().nullable().optional(), date_end: z.iso.date().nullable().optional() });
export const timelineEditorState = z.object({ deferred: z.boolean().optional(), incident: z.object({ approximateDate: z.string(), time: z.string(), platform: z.string(), title: z.string(), description: z.string(), existingEvidence: z.string(), attachments: z.array(z.string()) }).default({ approximateDate: "", time: "", platform: "", title: "", description: "", existingEvidence: "", attachments: [] }), responses: z.record(z.string(), z.string()).default({}) });
export const chronologySchema = z.object({
  ai_timeline_allowed: z.boolean().optional(),
  editor_state: timelineEditorState.optional(),
  story_version: z.number().int().nonnegative().optional(),
  version: z.number().int().nonnegative(), assessment_id: z.string().uuid().nullable(),
  status: z.enum(["ai_draft", "not_ready", "private_draft", "survivor_edited", "survivor_confirmed"]),
  events: z.array(chronologyEvent), can_edit: z.boolean(), newer_ai_draft: z.boolean(),
  needs_review: z.boolean().optional(),
  ordering_confidence: z.enum(["clear", "tentative", "uncertain", "human_reviewed"]), ordering_reason: z.string(),
});
export const chronologyUpdate = z.object({ editor_state: timelineEditorState.optional(), expected_story_version: z.number().int().nonnegative().optional(), expected_version: z.number().int().nonnegative(), assessment_id: z.string().uuid().nullable(), status: z.enum(["private_draft", "survivor_edited", "survivor_confirmed"]), events: z.array(chronologyEvent).max(100) });
export type ChronologyEvent = z.infer<typeof chronologyEvent>;

export const suggestionPreviewInput = z.object({ hide_terms: z.array(z.string().trim().min(1).max(160)).max(40), timezone: z.string().max(80) }).strict();
export const suggestionGenerateInput = suggestionPreviewInput.extend({ preview_digest: z.string().regex(/^[a-f0-9]{64}$/), reviewed_reduced_copy: z.boolean(), fictional_test: z.boolean() }).strict();
export const suggestionPreview = z.object({ preview_digest: z.string(), reduced_text: z.string(), timeline_version: z.number().int(), fictional_only: z.boolean(), automatic_allowed: z.boolean().optional() });
export const suggestionResult = z.object({ story_version: z.number().int().nonnegative().optional(), events: z.array(chronologyEvent).max(30), timeline_version: z.number().int(), cached: z.boolean() });
