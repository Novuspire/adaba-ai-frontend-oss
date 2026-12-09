import { redirect } from "next/navigation";
import { getCase } from "@/features/cases/server";
import { uuidSchema } from "@/lib/api/schemas";
import type { Metadata } from "next";

import { EvidenceStep } from "@/components/survivor/report/evidence-step";
import { ReportWizardShell } from "@/components/survivor/report/report-wizard-shell";

export const metadata: Metadata = {
  title: "Add supporting evidence | Justice Intake",
  description: "Optionally add files or links that support your report.",
};

export default async function EvidencePage({ searchParams }: {
  searchParams: Promise<{ caseId?: string }>;
}) {
  const query = await searchParams;
  const parsed = uuidSchema.safeParse(query.caseId);
  if (!parsed.success) redirect("/survivor/reports/new/testimony");
  const report = await getCase(parsed.data);
  if (report.status !== "draft") redirect(`/survivor/cases/${report.id}`);
  return (
    <ReportWizardShell activeStep={4}>
      <EvidenceStep key={report.id} report={report} />
    </ReportWizardShell>
  );
}
