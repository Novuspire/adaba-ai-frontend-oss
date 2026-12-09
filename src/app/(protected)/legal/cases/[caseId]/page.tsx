import { notFound } from "next/navigation";
import { LawyerCaseDetails } from "@/components/legal/lawyer-case-details";
import { DashboardServiceError } from "@/components/survivor/dashboard-service-error";
import { readLegalCasesInput, readLegalCaseTab } from "@/features/legal-workspace/navigation";
import { loadLegalCase } from "@/features/legal-workspace/server";
import { ApiError } from "@/lib/api/client";
import { uuidSchema } from "@/lib/api/schemas";

export default async function LawyerCasePage({ params, searchParams }: {
  params: Promise<{ caseId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const caseId = uuidSchema.safeParse((await params).caseId);
  if (!caseId.success) notFound();
  const query = await searchParams;
  let detail;
  try {
    detail = await loadLegalCase(caseId.data, readLegalCaseTab(query.tab) === "messages");
  } catch (error) {
    if (error instanceof ApiError && [403, 404].includes(error.status)) notFound();
    if (error instanceof ApiError && error.status >= 500) return <DashboardServiceError />;
    throw error;
  }
  return <LawyerCaseDetails key={detail.id} detail={detail} listInput={readLegalCasesInput(query)} />;
}
