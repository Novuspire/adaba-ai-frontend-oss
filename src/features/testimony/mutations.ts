"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { caseKeys } from "@/features/cases/keys";
import { patchTestimony, postTestimony, removeTestimony } from "@/features/testimony/api";
import type { CreateTestimonyInput, UpdateTestimonyInput } from "@/features/testimony/types";

function invalidateTestimonies(queryClient: ReturnType<typeof useQueryClient>, caseId: string) {
  void queryClient.invalidateQueries({ queryKey: caseKeys.detail(caseId), exact: true });
  void queryClient.invalidateQueries({ queryKey: caseKeys.testimonies(caseId), exact: true });
}

export function useCreateTestimony() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ caseId, input }: { caseId: string; input: CreateTestimonyInput }) =>
      postTestimony(caseId, input),
    onSuccess: (testimony, { caseId }) => {
      queryClient.setQueryData(caseKeys.testimony(caseId, testimony.id), testimony);
      invalidateTestimonies(queryClient, caseId);
    },
  });
}

export function useUpdateTestimony() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      caseId,
      testimonyId,
      input,
    }: {
      caseId: string;
      testimonyId: string;
      input: UpdateTestimonyInput;
    }) => patchTestimony(caseId, testimonyId, input),
    onSuccess: (testimony, { caseId }) => {
      queryClient.setQueryData(caseKeys.testimony(caseId, testimony.id), testimony);
      invalidateTestimonies(queryClient, caseId);
    },
  });
}

export function useDeleteTestimony() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ caseId, testimonyId }: { caseId: string; testimonyId: string }) =>
      removeTestimony(caseId, testimonyId),
    onSuccess: ({ testimony_id: testimonyId }, { caseId }) => {
      queryClient.removeQueries({ queryKey: caseKeys.testimony(caseId, testimonyId) });
      invalidateTestimonies(queryClient, caseId);
    },
  });
}
