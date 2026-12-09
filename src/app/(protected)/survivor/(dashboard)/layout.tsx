import type { ReactNode } from "react";

import { SurvivorShell } from "@/components/survivor/survivor-shell";
import { requireCurrentUser } from "@/lib/auth/dal";

export default async function SurvivorDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireCurrentUser();

  return (
    <SurvivorShell
      user={{
        alias: user.survivor_alias,
      }}
    >
      {children}
    </SurvivorShell>
  );
}
