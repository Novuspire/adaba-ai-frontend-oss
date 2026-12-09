import type { Metadata } from "next";

import { ForgotPasswordPanel } from "@/components/auth/forgot-password-panel";
import { AuthShell } from "@/components/auth/auth-shell";

export const metadata: Metadata = {
  title: "Reset Password | Justice Intake",
  description: "Securely reset the password for your Justice Intake account.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell>
      <ForgotPasswordPanel />
    </AuthShell>
  );
}
