import { queryOptions } from "@tanstack/react-query";

import { caseKeys } from "@/features/cases/keys";
import { fetchEvidence } from "@/features/evidence/api";

export const evidenceQueries = {
  list: (caseId: string) => queryOptions({
    queryKey: caseKeys.evidences(caseId),
    queryFn: ({ signal }) => fetchEvidence(caseId, signal),
    staleTime: 60 * 1_000,
  }),
};
