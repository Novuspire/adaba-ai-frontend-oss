import { TestPhaseBanner } from "@/components/ui/test-phase-banner";
import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <><TestPhaseBanner />{children}</>;
}
