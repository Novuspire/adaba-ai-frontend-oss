import type { Metadata } from "next";
import { LiveCasesSection } from "@/components/survivor/cases/live-cases-section";
import { DashboardServiceError } from "@/components/survivor/dashboard-service-error";
import { listCases } from "@/features/cases/server";
import { ApiError } from "@/lib/api/client";
import { requireCurrentUser } from "@/lib/auth/dal";
export const metadata: Metadata = { title: "My Cases | Justice Intake" };
export default async function SurvivorCasesPage() {
  await requireCurrentUser();
  let reports;
  try { reports = await listCases(); }
  catch (error) {
    if (error instanceof ApiError && error.status >= 500) return <DashboardServiceError />;
    throw error;
  }
  return <LiveCasesSection reports={reports} />;
}
