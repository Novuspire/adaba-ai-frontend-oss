import { z } from "zod";
import { uuidSchema } from "@/lib/api/schemas";
export const caseMessage = z.object({ id: uuidSchema, text: z.string(), at: z.string(), from_me: z.boolean(), sender_label: z.string(), delivery_status: z.enum(["sent", "read"]).optional().default("sent"), is_unread: z.boolean().optional().default(false) });
export const caseThread = z.object({ survivor_label: z.string().nullable().optional(), assignment_token: z.string(), conversation_id: uuidSchema.nullable(), messages: z.array(caseMessage), unread_count: z.number().int().nonnegative().optional().default(0), has_more: z.boolean().default(false), can_send: z.boolean(), reason: z.string().nullable() });
export const messageInput = z.object({ content: z.string().trim().min(1).max(4000), request_id: uuidSchema, assignment_token: z.string().min(1).max(160), kind: z.enum(["message", "clarification"]).default("message"), assessment_id: uuidSchema.nullable().optional(), event_index: z.number().int().min(0).nullable().optional(), timeline_version: z.number().int().min(0).nullable().optional(), timeline_event_id: z.string().min(1).max(100).nullable().optional() }).strict();
export const receiptInput = z.object({ through_message_id: uuidSchema }).strict();
export type CaseMessage = z.infer<typeof caseMessage>;
