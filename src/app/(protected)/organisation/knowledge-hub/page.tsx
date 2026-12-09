import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { PrivateLibraryUpload } from "@/components/organisation/private-library-upload";
import { Button } from "@/components/ui/button";
import { requireDashboardAccess } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Knowledge Hub | Justice Intake", robots: { index: false, follow: false } };

export default async function OrganisationKnowledgeHubPage() {
  await requireDashboardAccess("organisation");

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-5 py-7 sm:px-8 sm:py-9">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="dashboard-type-page-title font-heading font-bold leading-tight tracking-[-0.03em] text-organisation-ink">Knowledge Hub</h1>
          <p className="dashboard-type-body mt-2 text-organisation-muted">Manage legal sources for case assessments.</p>
        </div>
        <Button nativeButton={false} render={<Link href="/organisation/knowledge" />} variant="soft-outline">
          Open AI Sandbox <ArrowRight data-icon="inline-end" aria-hidden="true" />
        </Button>
      </header>
      <PrivateLibraryUpload />
    </div>
  );
}
