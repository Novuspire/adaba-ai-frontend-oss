import { uuidSchema } from "@/lib/api/schemas";
import type { Metadata } from "next";
import { authenticatedRequest } from "@/lib/auth/dal";
import { ApiError } from "@/lib/api/client";
import { savedConsentChoicesSchema, type SavedConsentChoices } from "@/features/consent/schemas";

import { ConsentStep } from "@/components/survivor/report/consent-step";
import { ReportWizardShell } from "@/components/survivor/report/report-wizard-shell";

export const metadata: Metadata = {
  title: "Create a report | Justice Intake",
  description: "Begin a private, encrypted report at your own pace.",
};

export default async function NewReportPage({ searchParams }: { searchParams: Promise<{ caseId?: string }> }) {
  const { data: caseId } = uuidSchema.safeParse((await searchParams).caseId);
  let savedChoices: SavedConsentChoices | undefined;
  if (caseId) {
    try {
      savedChoices = savedConsentChoicesSchema.parse(
        await authenticatedRequest(`/case-consents/${caseId}`, { cache: "no-store" }),
      );
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 404)) throw error;
    }
  }
  return (
    <ReportWizardShell activeStep={1}>
      <ConsentStep key={caseId ?? "new"} caseId={caseId} savedChoices={savedChoices} />
    </ReportWizardShell>
  );
}
