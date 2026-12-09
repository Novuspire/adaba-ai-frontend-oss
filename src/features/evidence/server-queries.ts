import "server-only";

import { queryOptions } from "@tanstack/react-query";

import { caseKeys } from "@/features/cases/keys";
import { listEvidence } from "@/features/evidence/server";

export const evidenceServerQueries = {
  list: (caseId: string) => queryOptions({
    queryKey: caseKeys.evidences(caseId),
    queryFn: () => listEvidence(caseId),
    staleTime: 60 * 1_000,
  }),
};
