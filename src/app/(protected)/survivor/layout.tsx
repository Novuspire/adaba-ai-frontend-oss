import type { ReactNode } from "react";
import { requireDashboardAccess } from "@/lib/auth/dal";

export default async function SurvivorLayout({ children }: { children: ReactNode }) {
  await requireDashboardAccess("survivor");
  return children;
}
