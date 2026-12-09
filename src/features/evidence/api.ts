import {
  createEvidenceInputSchema,
  evidenceDeleteSchema,
  evidenceListSchema,
  evidenceSchema,
  draftEvidenceContextSchema,
} from "@/features/evidence/schemas";
import type { CreateEvidenceInput } from "@/features/evidence/types";
import { browserApiRequest } from "@/lib/api/browser";
import { appendOptionalString } from "@/lib/api/form-data";

export async function fetchEvidence(caseId: string, signal?: AbortSignal) {
  return evidenceListSchema.parse(await browserApiRequest(
    `/api/cases/${caseId}/evidences`,
    { signal },
  ));
}

export async function postEvidence(caseId: string, input: CreateEvidenceInput) {
  const payload = createEvidenceInputSchema.parse(input);
  const formData = new FormData();
  appendOptionalString(formData, "client_id", payload.client_id);
  if (payload.file) formData.set("file", payload.file, payload.file.name);
  appendOptionalString(formData, "link", payload.link);
  appendOptionalString(formData, "context", payload.context);
  appendOptionalString(formData, "variant", payload.variant);
  return evidenceSchema.parse(await browserApiRequest(
    `/api/cases/${caseId}/evidences`,
    { method: "POST", body: formData },
  ));
}

export async function removeEvidence(caseId: string, evidenceId: string) {
  return evidenceDeleteSchema.parse(await browserApiRequest(
    `/api/cases/${caseId}/evidences/${evidenceId}`,
    { method: "DELETE" },
  ));
}

export async function saveEvidenceContext(caseId: string, evidenceId: string, context: string, expectedContext: string) {
  return evidenceSchema.parse(await browserApiRequest(`/api/cases/${caseId}/evidences/${evidenceId}`, {
    method: "PATCH", body: JSON.stringify(draftEvidenceContextSchema.parse({ context, expected_context: expectedContext })),
  }));
}
