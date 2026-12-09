import "server-only";

import {
  caseListSchema,
  caseSchema,
  createCaseInputSchema,
  deleteCaseConfirmationSchema,
  deleteCaseInitiationSchema,
  deleteCaseInputSchema,
} from "@/features/cases/schemas";
import type { DeleteCaseInput } from "@/features/cases/types";
import { ApiError } from "@/lib/api/client";
import { optionalFormFile, optionalFormString } from "@/lib/api/form-data";
import { uuidSchema } from "@/lib/api/schemas";
import { parseApiResponse } from "@/lib/api/validation";
import { authenticatedRequest } from "@/lib/auth/dal";

export async function listCases(persistRefresh = false) {
  return parseApiResponse(caseListSchema, await authenticatedRequest<unknown>(
    "/cases",
    {},
    { persistRefresh },
  ));
}

export async function getCase(caseId: string, persistRefresh = false) {
  const id = uuidSchema.parse(caseId);
  return parseApiResponse(caseSchema, await authenticatedRequest<unknown>(
    `/cases/${id}`,
    {},
    { persistRefresh },
  ));
}

export async function createCase(formData: FormData) {
  const payload = createCaseInputSchema.parse({
    media: optionalFormFile(formData, "media"),
    platform: optionalFormString(formData, "platform"),
    date: optionalFormString(formData, "date"),
    text: optionalFormString(formData, "text"),
    additional_context: optionalFormString(formData, "additional_context"),
  });
  const upstream = new FormData();
  upstream.set("media", payload.media, payload.media.name);
  upstream.set("platform", payload.platform);
  upstream.set("date", payload.date);
  if (payload.text !== undefined) upstream.set("text", payload.text);
  if (payload.additional_context !== undefined) {
    upstream.set("additional_context", payload.additional_context);
  }

  const response = await authenticatedRequest<unknown>(
    "/cases",
    { method: "POST", body: upstream },
    { persistRefresh: true },
  );
  return parseApiResponse(caseSchema, response);
}

export async function submitCase(caseId: string) {
  const id = uuidSchema.parse(caseId);
  const current = await getCase(id, true);
  if (current.status === "submitted") return current;
  if (current.status !== "draft") {
    throw new ApiError("Only draft cases can be submitted.", 409);
  }
  return parseApiResponse(caseSchema, await authenticatedRequest<unknown>(
    `/cases/${id}/submit`,
    { method: "POST" },
    { persistRefresh: true },
  ));
}

export async function initiateCaseDeletion(caseId: string) {
  const id = uuidSchema.parse(caseId);
  return parseApiResponse(deleteCaseInitiationSchema, await authenticatedRequest<unknown>(
    `/cases/${id}/delete/initiate`,
    { method: "POST" },
    { persistRefresh: true },
  ));
}

export async function confirmCaseDeletion(caseId: string, input: DeleteCaseInput) {
  const id = uuidSchema.parse(caseId);
  const payload = deleteCaseInputSchema.parse(input);
  return parseApiResponse(deleteCaseConfirmationSchema, await authenticatedRequest<unknown>(
    `/cases/${id}/delete/confirm`,
    { method: "POST", body: JSON.stringify(payload) },
    { persistRefresh: true },
  ));
}
