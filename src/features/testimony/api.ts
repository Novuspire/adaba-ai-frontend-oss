import { testimonyInputToFormData } from "@/features/testimony/form";
import {
  createTestimonyInputSchema,
  testimonyDeleteSchema,
  testimonyListSchema,
  testimonySchema,
  updateTestimonyInputSchema,
} from "@/features/testimony/schemas";
import type { CreateTestimonyInput, UpdateTestimonyInput } from "@/features/testimony/types";
import { browserApiRequest } from "@/lib/api/browser";

export async function fetchTestimonies(caseId: string, signal?: AbortSignal) {
  return testimonyListSchema.parse(await browserApiRequest(
    `/api/cases/${caseId}/testimonies`,
    { signal },
  ));
}

export async function fetchTestimony(
  caseId: string,
  testimonyId: string,
  signal?: AbortSignal,
) {
  return testimonySchema.parse(await browserApiRequest(
    `/api/cases/${caseId}/testimonies/${testimonyId}`,
    { signal },
  ));
}

export async function postTestimony(caseId: string, input: CreateTestimonyInput) {
  const payload = createTestimonyInputSchema.parse(input);
  return testimonySchema.parse(await browserApiRequest(
    `/api/cases/${caseId}/testimonies`,
    { method: "POST", body: testimonyInputToFormData(payload) },
  ));
}

export async function patchTestimony(
  caseId: string,
  testimonyId: string,
  input: UpdateTestimonyInput,
) {
  const payload = updateTestimonyInputSchema.parse(input);
  return testimonySchema.parse(await browserApiRequest(
    `/api/cases/${caseId}/testimonies/${testimonyId}`,
    { method: "PATCH", body: testimonyInputToFormData(payload) },
  ));
}

export async function removeTestimony(caseId: string, testimonyId: string) {
  return testimonyDeleteSchema.parse(await browserApiRequest(
    `/api/cases/${caseId}/testimonies/${testimonyId}`,
    { method: "DELETE" },
  ));
}
