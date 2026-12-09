import { notFound } from "next/navigation";
import { listCases } from "@/features/cases/server";
import { uuidSchema } from "@/lib/api/schemas";
import { SafetyPreferencesPage } from "@/components/survivor/safety-preferences-page";

export const metadata = { title: "Safety and contact | Justice Intake" };
export default async function SafetyPage({ searchParams }: { searchParams: Promise<{ caseId?: string }> }) {
  const { caseId } = await searchParams;
  if (caseId && !uuidSchema.safeParse(caseId).success) notFound();
  const cases = await listCases();
  if (caseId && !cases.some(item => item.id === caseId)) notFound();
  return <SafetyPreferencesPage cases={cases.map(({ id, case_no, status }) => ({ id, case_no, status }))} initialCaseId={caseId} />;
}
