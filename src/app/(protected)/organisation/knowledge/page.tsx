import type { Metadata } from "next";

import { SandboxTestSection } from "@/components/organisation/sandbox-test-section";

export const metadata: Metadata = { title: "AI Sandbox | Justice Intake", robots: { index: false, follow: false } };

export default function OrganisationKnowledgePage() {
  return <SandboxTestSection />;
}
