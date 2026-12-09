import type { ReactNode } from "react";
import { OrganisationShell } from "@/components/organisation/organisation-shell";
import { requireDashboardAccess } from "@/lib/auth/dal";

export default async function OrganisationLayout({ children }: { children: ReactNode }) {
  const user = await requireDashboardAccess("organisation");
  return <OrganisationShell user={{ firstName: user.first_name, lastName: user.last_name, email: user.email }}>{children}</OrganisationShell>;
}
