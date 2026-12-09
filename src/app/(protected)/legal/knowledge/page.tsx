import { notFound } from "next/navigation";

import { KnowledgeCaseList, KnowledgeCaseSources } from "@/components/legal/lawyer-knowledge-hub";
import { DashboardServiceError } from "@/components/survivor/dashboard-service-error";
import { readLegalCasesInput } from "@/features/legal-workspace/navigation";
import { loadLegalCase, loadLegalCases } from "@/features/legal-workspace/server";
import { ApiError } from "@/lib/api/client";
import { uuidSchema } from "@/lib/api/schemas";

export default async function LawyerKnowledgePage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  if (query.case === undefined) {
    const input = readLegalCasesInput({ offset: query.offset });
    const { page, error } = await loadLegalCases({ offset: String(input.offset) });
    return (
      <section aria-labelledby="knowledge-heading" className="dashboard-typography mx-auto w-full max-w-[1200px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <header>
          <h1 id="knowledge-heading" className="dashboard-type-page-title font-heading font-bold">Knowledge Hub</h1>
          <p className="mt-1 text-sm text-muted-foreground">Choose an assigned case to review the legal passages behind its assessment.</p>
        </header>
        <KnowledgeCaseList page={page} error={error} />
      </section>
    );
  }

  const caseId = uuidSchema.safeParse(query.case);
  if (!caseId.success) notFound();
  let detail;
  try {
    detail = await loadLegalCase(caseId.data, false);
  } catch (error) {
    if (error instanceof ApiError && [403, 404].includes(error.status)) notFound();
    if (error instanceof ApiError && error.status >= 500) return <DashboardServiceError />;
    throw error;
  }
  return (
    <section aria-labelledby="knowledge-heading" className="dashboard-typography mx-auto w-full max-w-[1200px] space-y-4 px-4 py-6 sm:px-6 lg:px-8">
      <h1 id="knowledge-heading" className="dashboard-type-page-title font-heading font-bold">Knowledge Hub</h1>
      <KnowledgeCaseSources detail={detail} listInput={readLegalCasesInput(query)} />
    </section>
  );
}
