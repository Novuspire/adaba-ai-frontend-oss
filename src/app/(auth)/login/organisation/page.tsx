import type { Metadata } from "next";

import { AuthPanel } from "@/components/auth/auth-panel";
import { OrganisationAuthShell } from "@/components/auth/organisation-auth-shell";
import { getSafeRedirectPath } from "@/lib/auth/routing";

export const metadata: Metadata = {
  title: "Organisation Sign In | Justice Intake",
  description: "Sign in to your Justice Intake organisation account to coordinate cases and manage support.",
};

type OrganisationLoginPageProps = {
  searchParams: Promise<{ redirectTo?: string | string[] }>;
};

export default async function OrganisationLoginPage({ searchParams }: OrganisationLoginPageProps) {
  const params = await searchParams;
  const requestedPath = Array.isArray(params.redirectTo) ? params.redirectTo[0] : params.redirectTo;
  const redirectTo = getSafeRedirectPath(requestedPath ?? null) ?? "/organisation/dashboard";

  return (
    <OrganisationAuthShell>
      <AuthPanel initialTab="login" audience="organisation" redirectTo={redirectTo} />
    </OrganisationAuthShell>
  );
}
