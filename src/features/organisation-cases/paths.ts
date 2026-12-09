import { listInput } from "./schemas";
import type { z } from "zod";

export type CaseListInput = z.infer<typeof listInput>;
const casesPath = "/organisation/cases";

export function parseCaseListQuery(params: Record<string, string | string[] | undefined>) {
  const { filter, sort, offset, limit } = params;
  return listInput.safeParse({ filter, sort, offset, limit });
}

function withListQuery(path: string, input?: CaseListInput) {
  if (!input) return path;
  const query = new URLSearchParams({
    filter: input.filter,
    sort: input.sort,
    offset: String(input.offset),
    limit: String(input.limit),
  });
  return `${path}?${query}`;
}

export function caseListHref(input?: CaseListInput) {
  return withListQuery(casesPath, input);
}

export function caseDetailHref(caseId: string, input?: CaseListInput) {
  return withListQuery(`${casesPath}/${encodeURIComponent(caseId)}`, input);
}
