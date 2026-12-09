import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { OrganisationCasesSection } from "@/components/organisation/organisation-cases-section";
import { caseDetailHref, parseCaseListQuery } from "@/features/organisation-cases/paths";
import { loadOrganisationCases } from "@/features/organisation-cases/server";
import { uuidSchema } from "@/lib/api/schemas";

export const metadata: Metadata = {
  title: "Cases | Justice Intake",
  robots: { index: false, follow: false },
};

export default async function OrganisationCasesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const legacyCase = uuidSchema.safeParse(params.case);
  if (legacyCase.success) redirect(caseDetailHref(legacyCase.data, parseCaseListQuery(params).data));
  return <OrganisationCasesSection {...await loadOrganisationCases(params)} />;
}
