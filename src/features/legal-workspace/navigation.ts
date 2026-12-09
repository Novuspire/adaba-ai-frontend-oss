import { z } from "zod";
import { legalFilter } from "./schemas";

export const legalCasesInput = z.object({
  filter: legalFilter.default("all"),
  sort: z.enum(["recent", "reported", "priority"]).default("recent"),
  offset: z.coerce.number().int().min(0).default(0),
  case_status: z.enum(["all", "submitted", "under_review", "lawyer_assigned", "evidence_verified", "court_ready", "closed"]).default("all"),
});
export type LegalCasesInput = z.infer<typeof legalCasesInput>;

const defaultList = legalCasesInput.parse({});

export function readLegalCasesInput(query: Record<string, unknown>) {
  const parsed = legalCasesInput.safeParse(query);
  return parsed.success ? parsed.data : defaultList;
}

export const legalCaseTab = z.enum(["overview", "testimony", "timeline", "evidence", "messages", "documents", "safety"]);
export type LegalCaseTab = z.infer<typeof legalCaseTab>;

export function readLegalCaseTab(value: unknown) {
  const parsed = legalCaseTab.safeParse(value);
  return parsed.success ? parsed.data : "overview";
}

function listQuery(list: LegalCasesInput) {
  const query = new URLSearchParams();
  for (const key of Object.keys(defaultList) as (keyof LegalCasesInput)[]) {
    if (list[key] !== defaultList[key]) query.set(key, String(list[key]));
  }
  return query;
}

function withQuery(path: string, query: URLSearchParams) {
  return query.size ? `${path}?${query}` : path;
}

export function legalCasesHref(list = defaultList) {
  return withQuery("/legal/cases", listQuery(list));
}

export function legalCaseHref(caseId: string, tab: LegalCaseTab = "overview", list = defaultList) {
  const query = listQuery(list);
  if (tab !== "overview") query.set("tab", tab);
  return withQuery(`/legal/cases/${encodeURIComponent(caseId)}`, query);
}

export function legalKnowledgeHref(caseId: string, list = defaultList) {
  const query = listQuery(list);
  query.set("case", caseId);
  return withQuery("/legal/knowledge", query);
}
