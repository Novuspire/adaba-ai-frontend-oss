import type { Metadata } from "next";
import { requireDashboardAccess } from "@/lib/auth/dal";
import { loadLawyerProfile } from "@/features/lawyer-profile/server";
import type { LawyerProfile } from "@/features/lawyer-profile/schemas";
import { LawyerProfileSection } from "@/components/legal/lawyer-profile-section";
export const metadata: Metadata = {
  title: "Professional profile | Justice Intake",
  robots: { index: false, follow: false },
};
export default async function LawyerProfilePage() {
  await requireDashboardAccess("lawyer");
  let profile: LawyerProfile | null = null,
    error: string | null = null;
  try {
    profile = await loadLawyerProfile();
  } catch (e) {
    error = e instanceof Error ? e.message : "Profile could not be loaded.";
  }
  return <LawyerProfileSection initialProfile={profile} initialError={error} />;
}
