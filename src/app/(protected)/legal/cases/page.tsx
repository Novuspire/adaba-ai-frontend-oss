import { notFound, redirect } from "next/navigation";
import { LawyerCasesSection } from "@/components/legal/lawyer-cases-section";
import { legalCaseHref, readLegalCasesInput, readLegalCaseTab } from "@/features/legal-workspace/navigation";
import { loadLegalCases } from "@/features/legal-workspace/server";
import { uuidSchema } from "@/lib/api/schemas";

export default async function LawyerCasesPage({ searchParams }: { searchParams: Promise<Record<string,string|string[]|undefined>> }) {
  const params = await searchParams;
  if (params.case !== undefined) {
    const caseId = uuidSchema.safeParse(params.case);
    if (!caseId.success) notFound();
    redirect(legalCaseHref(caseId.data, readLegalCaseTab(params.tab), readLegalCasesInput(params)));
  }
  const data = await loadLegalCases(params);
  return <LawyerCasesSection {...data} />;
}
