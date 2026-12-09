import type { Metadata } from "next";
import { WorkspaceSearchSection } from "@/components/workspace/search-section";
import { loadSearch } from "@/features/workspace/server";
export const metadata: Metadata = { title: "Search | Justice Intake", robots: { index: false, follow: false } };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) { return <WorkspaceSearchSection {...await loadSearch("organisation", await searchParams)} />; }
