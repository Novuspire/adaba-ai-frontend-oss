import { requireDashboardAccess } from "@/lib/auth/dal";
import { loadPreparation } from "@/features/preparation/server";
import { CaseDocumentsSection } from "./case-documents-section";

export async function CaseDocumentsPage({ audience, searchParams }: {
  audience: "organisation" | "lawyer"; searchParams: Promise<{ case?: string }>;
}) {
  await requireDashboardAccess(audience);
  const query = await searchParams;
  const data = await loadPreparation(query.case);
  const revision = data.workspace?.documents.map((item) => item.review?.id ?? "pending").join(":");
  return <CaseDocumentsSection key={`${data.selectedId}-${data.workspace?.assessment?.id}-${data.workspace?.status}-${revision}-${data.error}`} {...data} audience={audience} />;
}
