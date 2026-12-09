import "server-only";

import {
  createEvidenceInputSchema,
  evidenceDeleteSchema,
  evidenceListSchema,
  evidenceSchema,
  draftEvidenceContextSchema,
} from "@/features/evidence/schemas";
import { optionalFormFile, optionalFormString } from "@/lib/api/form-data";
import { uuidSchema } from "@/lib/api/schemas";
import { parseApiResponse } from "@/lib/api/validation";
import { authenticatedRequest } from "@/lib/auth/dal";

export async function listEvidence(caseId: string, persistRefresh = false) {
  const id = uuidSchema.parse(caseId);
  return parseApiResponse(evidenceListSchema, await authenticatedRequest<unknown>(
    `/cases/${id}/evidences`,
    {},
    { persistRefresh },
  ));
}

export async function createEvidence(caseId: string, formData: FormData) {
  const id = uuidSchema.parse(caseId);
  const payload = createEvidenceInputSchema.parse({
    client_id: optionalFormString(formData, "client_id"),
    file: optionalFormFile(formData, "file"),
    link: optionalFormString(formData, "link"),
    context: optionalFormString(formData, "context"),
    variant: optionalFormString(formData, "variant"),
  });
  const upstream = new FormData();
  if (payload.client_id) upstream.set("client_id", payload.client_id);
  if (payload.file) upstream.set("file", payload.file, payload.file.name);
  if (payload.link) upstream.set("link", payload.link);
  if (payload.context) upstream.set("context", payload.context);
  if (payload.variant) upstream.set("variant", payload.variant);

  return parseApiResponse(evidenceSchema, await authenticatedRequest<unknown>(
    `/cases/${id}/evidences`,
    { method: "POST", body: upstream },
    { persistRefresh: true },
  ));
}

export async function deleteEvidence(caseId: string, evidenceId: string) {
  const validCaseId = uuidSchema.parse(caseId);
  const validEvidenceId = uuidSchema.parse(evidenceId);
  return parseApiResponse(evidenceDeleteSchema, await authenticatedRequest<unknown>(
    `/cases/${validCaseId}/evidences/${validEvidenceId}`,
    { method: "DELETE" },
    { persistRefresh: true },
  ));
}

export async function updateEvidenceContext(caseId: string, evidenceId: string, input: unknown) {
  const path = `/cases/${uuidSchema.parse(caseId)}/evidences/${uuidSchema.parse(evidenceId)}`;
  return parseApiResponse(evidenceSchema, await authenticatedRequest(path, {
    method: "PATCH", body: JSON.stringify(draftEvidenceContextSchema.parse(input)),
  }, { persistRefresh: true }));
}
