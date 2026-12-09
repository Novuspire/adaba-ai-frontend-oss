import type { Metadata } from "next";

import { OrganisationLawyersSection } from "@/components/organisation/organisation-lawyers-section";
import { requireDashboardAccess, authenticatedRequest } from "@/lib/auth/dal";
import { lawyerMembersSchema, type LawyerMember } from "@/features/lawyer-profile/schemas";

export const metadata: Metadata = { title: "Lawyers | Justice Intake", robots: { index: false, follow: false } };

export default async function OrganisationLawyersPage() {
  await requireDashboardAccess("organisation");
  let lawyers: LawyerMember[] = [];
  let error: string | null = null;
  try { lawyers = lawyerMembersSchema.parse(await authenticatedRequest("/staff/lawyers")); }
  catch (failure) { error = failure instanceof Error ? failure.message : "Lawyer profiles could not be loaded."; }
  return <OrganisationLawyersSection initialLawyers={lawyers} initialError={error} />;
}
