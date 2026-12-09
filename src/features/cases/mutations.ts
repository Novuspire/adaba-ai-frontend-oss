"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  deleteCase,
  postCase,
  postCaseSubmission,
  requestCaseDeletion,
} from "@/features/cases/api";
import { caseKeys } from "@/features/cases/keys";
import type { DeleteCaseInput } from "@/features/cases/types";

export function useCreateCase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postCase,
    onSuccess: (createdCase) => {
      queryClient.setQueryData(caseKeys.detail(createdCase.id), createdCase);
      void queryClient.invalidateQueries({ queryKey: caseKeys.lists() });
    },
  });
}

export function useSubmitCase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postCaseSubmission,
    onSuccess: (submittedCase) => {
      queryClient.setQueryData(caseKeys.detail(submittedCase.id), submittedCase);
      void queryClient.invalidateQueries({ queryKey: caseKeys.lists() });
    },
  });
}

export function useRequestCaseDeletion() {
  return useMutation({ mutationFn: requestCaseDeletion });
}

export function useDeleteCase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ caseId, input }: { caseId: string; input: DeleteCaseInput }) =>
      deleteCase(caseId, input),
    onSuccess: ({ case_id: caseId }) => {
      queryClient.removeQueries({ queryKey: caseKeys.detail(caseId) });
      void queryClient.invalidateQueries({ queryKey: caseKeys.lists() });
    },
  });
}
