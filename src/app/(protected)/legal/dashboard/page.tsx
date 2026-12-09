import { redirect } from "next/navigation";
import { loadLawyerProfile } from "@/features/lawyer-profile/server";
import { requireDashboardAccess } from "@/lib/auth/dal";
import { LawyerOverviewSection } from "@/components/legal/lawyer-overview-section";
import { loadLegalDashboard } from "@/features/legal-workspace/server";

export default async function LawyerDashboardPage() {
  const user = await requireDashboardAccess("lawyer");
  if (user.role === "lawyer") {
    let unverified = false;
    try { unverified = (await loadLawyerProfile()).status === "unverified"; } catch {}
    if (unverified) redirect("/legal/profile");
  }
  let initialOverview = null;
  let initialError = null;
  try { initialOverview = await loadLegalDashboard(); }
  catch { initialError = "Case data could not be loaded."; }
  return <LawyerOverviewSection firstName={user.first_name?.trim() || "there"} initialOverview={initialOverview} initialError={initialError} />;
}
