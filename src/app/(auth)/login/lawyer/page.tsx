import type { Metadata } from "next";

import { LawyerAuthShell } from "@/components/auth/lawyer-auth-shell";
import { LawyerAuthSection } from "@/components/auth/lawyer-auth-section";
import { getSafeRedirectPath } from "@/lib/auth/routing";

export const metadata: Metadata = {
  title: "Lawyer Sign In & Registration | Justice Intake",
  description: "Create a lawyer account or sign in to the Justice Intake legal workspace.",
};

type LawyerLoginPageProps = {
  searchParams: Promise<{ redirectTo?: string | string[]; tab?: string }>;
};

export default async function LawyerLoginPage({ searchParams }: LawyerLoginPageProps) {
  const params = await searchParams;
  const requestedPath = Array.isArray(params.redirectTo)
    ? params.redirectTo[0]
    : params.redirectTo;
  const redirectTo = getSafeRedirectPath(requestedPath ?? null) ?? "/legal/dashboard";

  return (
    <LawyerAuthShell>
      <LawyerAuthSection initialTab={params.tab === "register" ? "register" : "login"} redirectTo={redirectTo} />
    </LawyerAuthShell>
  );
}
