export const caseKeys = {
  all: ["cases"] as const,
  lists: () => [...caseKeys.all, "list"] as const,
  list: () => [...caseKeys.lists(), "current-user"] as const,
  details: () => [...caseKeys.all, "detail"] as const,
  detail: (caseId: string) => [...caseKeys.details(), caseId] as const,
  evidences: (caseId: string) => [...caseKeys.detail(caseId), "evidences"] as const,
  testimonies: (caseId: string) => [...caseKeys.detail(caseId), "testimonies"] as const,
  testimony: (caseId: string, testimonyId: string) => [
    ...caseKeys.testimonies(caseId),
    testimonyId,
  ] as const,
};
