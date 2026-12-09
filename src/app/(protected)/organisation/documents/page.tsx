import type { Metadata } from "next";
import { CaseDocumentsPage } from "@/components/preparation/case-documents-page";
export const metadata: Metadata = { title: "Case documents | Justice Intake", robots: { index: false, follow: false } };
export default function OrganisationDocumentsPage({ searchParams }: { searchParams: Promise<{ case?: string }> }) {
  return <CaseDocumentsPage audience="organisation" searchParams={searchParams} />;
}
