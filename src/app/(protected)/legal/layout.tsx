import type { ReactNode } from "react";

import { loadLawyerProfile } from "@/features/lawyer-profile/server";
import { LawyerShell } from "@/components/legal/lawyer-shell";
import { requireDashboardAccess } from "@/lib/auth/dal";

export default async function LegalLayout({ children }: { children: ReactNode }) {
  const user = await requireDashboardAccess("lawyer");

  let profileStatus: "verified" | "unverified" | "unavailable" = "unavailable";
  try { profileStatus = (await loadLawyerProfile()).status; } catch {}
  return (
    <LawyerShell
      profileStatus={profileStatus}
      user={{
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
      }}
    >
      {children}
    </LawyerShell>
  );
}
