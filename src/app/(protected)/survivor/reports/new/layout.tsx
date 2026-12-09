import type { ReactNode } from "react";
import { WizardDraftProvider } from "@/components/survivor/report/wizard-draft";
export default function ReportDraftLayout({ children }: { children: ReactNode }) {
  return <WizardDraftProvider>{children}</WizardDraftProvider>;
}
