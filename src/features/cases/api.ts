import {
  caseListSchema,
  caseSchema,
  createCaseInputSchema,
  deleteCaseConfirmationSchema,
  deleteCaseInitiationSchema,
  deleteCaseInputSchema,
} from "@/features/cases/schemas";
import type { CreateCaseInput, DeleteCaseInput } from "@/features/cases/types";
import { browserApiRequest } from "@/lib/api/browser";
import { appendOptionalString } from "@/lib/api/form-data";

export async function fetchCases(signal?: AbortSignal) {
  return caseListSchema.parse(await browserApiRequest("/api/cases", { signal }));
}

export async function fetchCase(caseId: string, signal?: AbortSignal) {
  return caseSchema.parse(await browserApiRequest(`/api/cases/${caseId}`, { signal }));
}

export async function postCase(input: CreateCaseInput) {
  const payload = createCaseInputSchema.parse(input);
  const formData = new FormData();
  formData.set("media", payload.media, payload.media.name);
  formData.set("platform", payload.platform);
  formData.set("date", payload.date);
  appendOptionalString(formData, "text", payload.text);
  appendOptionalString(formData, "additional_context", payload.additional_context);
  return caseSchema.parse(await browserApiRequest("/api/cases", {
    method: "POST",
    body: formData,
  }));
}

export async function postCaseSubmission(caseId: string) {
  return caseSchema.parse(await browserApiRequest(`/api/cases/${caseId}/submit`, {
    method: "POST",
  }));
}

export async function requestCaseDeletion(caseId: string) {
  return deleteCaseInitiationSchema.parse(await browserApiRequest(
    `/api/cases/${caseId}/delete/initiate`,
    { method: "POST" },
  ));
}

export async function deleteCase(caseId: string, input: DeleteCaseInput) {
  const payload = deleteCaseInputSchema.parse(input);
  return deleteCaseConfirmationSchema.parse(await browserApiRequest(
    `/api/cases/${caseId}/delete/confirm`,
    { method: "POST", body: JSON.stringify(payload) },
  ));
}
