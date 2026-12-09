"use client";
import { useQuery } from "@tanstack/react-query";
import { fetchCases } from "@/features/cases/api";
import type { Case } from "@/features/cases/types";
import { toCaseListItem } from "@/features/cases/presentation";
import { CasesPage } from "./cases-page";
export function LiveCasesSection({ reports }: { reports: Case[] }) {
  const query = useQuery({ queryKey: ["survivor-case-list"], queryFn: ({ signal }) => fetchCases(signal), initialData: reports, refetchInterval: 10000, refetchOnWindowFocus: true, retry: false });
  return <>{query.isError ? <p role="status" className="px-5 pt-4 text-sm text-muted-foreground">Case updates could not be refreshed. Showing the last loaded information.</p> : null}<CasesPage initialCases={query.data.map(toCaseListItem)} /></>;
}
