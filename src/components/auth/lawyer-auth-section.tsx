"use client";

import { useRouter } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { RegisterForm } from "@/components/auth/register-form";
import type { AuthTab } from "@/components/auth/auth-types";

export function LawyerAuthSection({ initialTab, redirectTo }: { initialTab: AuthTab; redirectTo: string }) {
  const router = useRouter();
  const selectTab = (tab: AuthTab) => router.push(tab === "register" ? "/login/lawyer?tab=register" : "/login/lawyer");
  return initialTab === "register"
    ? <RegisterForm audience="lawyer" onTabChange={selectTab} />
    : <LoginForm audience="lawyer" redirectTo={redirectTo} />;
}
