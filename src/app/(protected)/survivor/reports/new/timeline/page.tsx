import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { uuidSchema } from "@/lib/api/schemas";
import { getCase } from "@/features/cases/server";
import { ReportWizardShell } from "@/components/survivor/report/report-wizard-shell";
import { TimelineStep } from "@/components/survivor/report/timeline-step";
export const metadata: Metadata = { title: "Your timeline | Justice Intake" };
export default async function TimelinePage({ searchParams }: { searchParams: Promise<{ caseId?: string }> }) {
  const id = uuidSchema.safeParse((await searchParams).caseId);
  if (!id.success) redirect("/survivor/reports/new/testimony");
  const report = await getCase(id.data);
  if (report.status !== "draft") redirect(`/survivor/cases/${report.id}`);
  return <ReportWizardShell activeStep={3}><TimelineStep key={report.id} report={report} /></ReportWizardShell>;
}
