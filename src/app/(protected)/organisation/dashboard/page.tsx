import { loadOrganisationOverview } from "@/features/organisation-overview/server";
import type { Metadata } from "next";
import { OrganisationOverviewSection } from "@/components/organisation/organisation-overview-section";

export const metadata: Metadata = { title: "Organisation Dashboard | Justice Intake" };

export default async function OrganisationDashboardPage() {
  return <OrganisationOverviewSection {...await loadOrganisationOverview()} />;
}
