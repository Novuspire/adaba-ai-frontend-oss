"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { caseKeys } from "@/features/cases/keys";
import { postEvidence, removeEvidence } from "@/features/evidence/api";
import type { CreateEvidenceInput } from "@/features/evidence/types";

function invalidateCaseEvidence(queryClient: ReturnType<typeof useQueryClient>, caseId: string) {
  void queryClient.invalidateQueries({ queryKey: caseKeys.detail(caseId), exact: true });
  void queryClient.invalidateQueries({ queryKey: caseKeys.evidences(caseId), exact: true });
}

export function useCreateEvidence() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ caseId, input }: { caseId: string; input: CreateEvidenceInput }) =>
      postEvidence(caseId, input),
    onSuccess: (_evidence, { caseId }) => invalidateCaseEvidence(queryClient, caseId),
  });
}

export function useDeleteEvidence() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ caseId, evidenceId }: { caseId: string; evidenceId: string }) =>
      removeEvidence(caseId, evidenceId),
    onSuccess: (_result, { caseId }) => invalidateCaseEvidence(queryClient, caseId),
  });
}
