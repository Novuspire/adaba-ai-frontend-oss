"use client";
import { useQuery } from "@tanstack/react-query";
import { browserApiRequest } from "@/lib/api/browser";
import { workspaceSchema } from "@/features/preparation/schemas";
import { CaseDocumentsSection } from "@/components/preparation/case-documents-section";
import { Button } from "@/components/ui/button";

export function LawyerCaseDocuments({ caseId, caseNumber, status, onReviewSaved }: { caseId: string; caseNumber: string; status: string; onReviewSaved: () => void }) {
  const query = useQuery({ queryKey: ["case-documents", caseId], queryFn: async ({ signal }) => workspaceSchema.parse(await browserApiRequest(`/api/review/cases/${caseId}/documents`, { signal })) });
  if (query.isPending) return <p role="status">Loading case documents…</p>;
  if (query.isError) return <div role="alert"><p>Documents could not be loaded.</p><Button onClick={() => void query.refetch()}>Retry documents</Button></div>;
  return <CaseDocumentsSection key={`${caseId}-${query.data.assessment?.id}`} embedded audience="lawyer" selectedId={caseId} workspace={query.data} error={null} cases={[{ id: caseId, case_no: caseNumber, status, assigned_lawyer_id: null }]} onReviewSaved={onReviewSaved} />;
}
