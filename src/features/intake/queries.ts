import { useQuery } from "@tanstack/react-query";

import { browserApiRequest } from "@/lib/api/browser";
import { intakeReceiptSchema } from "./schema";

export function useCaseIntake(caseId: string, owner = false) {
  const url = `/api/${owner ? "cases" : "review/cases"}/${caseId}/survivor-intake`;
  const queryKey = ["survivor-intake", owner, caseId] as const;
  const query = useQuery({
    queryKey,
    queryFn: async ({ signal }) => intakeReceiptSchema.parse(await browserApiRequest(url, { signal })),
    refetchOnWindowFocus: false,
    retry: false,
  });
  return { url, queryKey, query };
}
