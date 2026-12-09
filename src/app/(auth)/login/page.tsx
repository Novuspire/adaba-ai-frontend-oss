import type { Metadata } from "next";

import { AuthPanel } from "@/components/auth/auth-panel";
import { AuthShell } from "@/components/auth/auth-shell";
import type { AuthTab } from "@/components/auth/auth-types";
import { getSafeRedirectPath } from "@/lib/auth/routing";

export const metadata: Metadata = {
  title: "Login | Justice Intake",
  description: "Sign in to your private Justice Intake space.",
};

type LoginPageProps = {
  searchParams: Promise<{
    redirectTo?: string | string[];
    tab?: string | string[];
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const requestedPath = Array.isArray(params.redirectTo)
    ? params.redirectTo[0]
    : params.redirectTo;
  const redirectTo = getSafeRedirectPath(requestedPath ?? null) ?? undefined;
  const selectedTab = Array.isArray(params.tab) ? params.tab[0] : params.tab;
  const initialTab: AuthTab = selectedTab === "register" ? "register" : "login";

  return (
    <AuthShell>
      <AuthPanel initialTab={initialTab} redirectTo={redirectTo} />
    </AuthShell>
  );
}
