import { redirect, notFound } from "next/navigation";
import { getCase } from "@/features/cases/server";
import { authenticatedRequest } from "@/lib/auth/dal";
import { storySchema } from "@/features/story/schema";
import { intakeReceiptSchema } from "@/features/intake/schema";
import { ApiError } from "@/lib/api/client";
import { uuidSchema } from "@/lib/api/schemas";
import type { Metadata } from "next";

import { ReportWizardShell } from "@/components/survivor/report/report-wizard-shell";
import { TestimonyStep } from "@/components/survivor/report/testimony-step";

export const metadata: Metadata = {
  title: "Tell us what happened | Justice Intake",
  description: "Describe what happened privately and at your own pace.",
};

export default async function TestimonyPage({ searchParams }: {
  searchParams: Promise<{ caseId?: string }>;
}) {
  const query = await searchParams;
  const parsed = query.caseId ? uuidSchema.safeParse(query.caseId) : null;
  if (parsed && !parsed.success) notFound();
  const id = parsed?.success ? parsed.data : undefined;
  let initialCase;
  if (id) {
    try { initialCase = await getCase(id); }
    catch (error) { if (!(error instanceof ApiError && error.status === 404)) throw error; }
    if (initialCase && initialCase.status !== "draft") redirect(`/survivor/cases/${id}`);
  }
  const [story, intake] = await Promise.all([
    initialCase ? authenticatedRequest(`/cases/${initialCase.id}/story`, { cache: "no-store" }).then(value => storySchema.parse(value)) : null,
    initialCase ? authenticatedRequest(`/cases/${initialCase.id}/survivor-intake`, { cache: "no-store" }).then(value => intakeReceiptSchema.parse(value)) : undefined,
  ]);
  if (initialCase && story?.pending_text !== null && story?.pending_text !== undefined && initialCase.testimonies[0]) {
    initialCase = { ...initialCase, testimonies: initialCase.testimonies.map((item, index) => index === 0 ? { ...item, text: story.pending_text } : item) };
  }
  return (
    <ReportWizardShell activeStep={2}>
      <TestimonyStep key={id ?? "new"} initialCase={initialCase} initialDraftId={id} initialStoryVersion={story?.version ?? 0} initialIntake={intake} />
    </ReportWizardShell>
  );
}
