import "server-only";

import { testimonyInputFromFormData, testimonyInputToFormData } from "@/features/testimony/form";
import {
  createTestimonyInputSchema,
  testimonyDeleteSchema,
  testimonyListSchema,
  testimonySchema,
  updateTestimonyInputSchema,
} from "@/features/testimony/schemas";
import { uuidSchema } from "@/lib/api/schemas";
import { parseApiResponse } from "@/lib/api/validation";
import { authenticatedRequest } from "@/lib/auth/dal";

export async function listTestimonies(caseId: string, persistRefresh = false) {
  const id = uuidSchema.parse(caseId);
  return parseApiResponse(testimonyListSchema, await authenticatedRequest<unknown>(
    `/cases/${id}/testimonies`,
    {},
    { persistRefresh },
  ));
}

export async function getTestimony(
  caseId: string,
  testimonyId: string,
  persistRefresh = false,
) {
  const validCaseId = uuidSchema.parse(caseId);
  const validTestimonyId = uuidSchema.parse(testimonyId);
  return parseApiResponse(testimonySchema, await authenticatedRequest<unknown>(
    `/cases/${validCaseId}/testimonies/${validTestimonyId}`,
    {},
    { persistRefresh },
  ));
}

export async function createTestimony(caseId: string, formData: FormData) {
  const id = uuidSchema.parse(caseId);
  const payload = createTestimonyInputSchema.parse(testimonyInputFromFormData(formData));
  return parseApiResponse(testimonySchema, await authenticatedRequest<unknown>(
    `/cases/${id}/testimonies`,
    { method: "POST", body: testimonyInputToFormData(payload) },
    { persistRefresh: true },
  ));
}

export async function updateTestimony(
  caseId: string,
  testimonyId: string,
  formData: FormData,
) {
  const validCaseId = uuidSchema.parse(caseId);
  const validTestimonyId = uuidSchema.parse(testimonyId);
  const payload = updateTestimonyInputSchema.parse(testimonyInputFromFormData(formData));
  return parseApiResponse(testimonySchema, await authenticatedRequest<unknown>(
    `/cases/${validCaseId}/testimonies/${validTestimonyId}`,
    { method: "PATCH", body: testimonyInputToFormData(payload) },
    { persistRefresh: true },
  ));
}

export async function deleteTestimony(caseId: string, testimonyId: string) {
  const validCaseId = uuidSchema.parse(caseId);
  const validTestimonyId = uuidSchema.parse(testimonyId);
  return parseApiResponse(testimonyDeleteSchema, await authenticatedRequest<unknown>(
    `/cases/${validCaseId}/testimonies/${validTestimonyId}`,
    { method: "DELETE" },
    { persistRefresh: true },
  ));
}
