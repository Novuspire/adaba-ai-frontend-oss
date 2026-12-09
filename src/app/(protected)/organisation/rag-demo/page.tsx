import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { RagDemo } from "@/components/rag/rag-demo";
import { requireCurrentUser } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Adaba RAG Demo | Justice Intake", robots: { index: false, follow: false } };

export default async function OrganisationRagDemoPage() {
  if (process.env.ADABA_LEGACY_RAG_DEMO_ENABLED !== "true") redirect("/organisation/knowledge");
  const user = await requireCurrentUser();
  if (user.id !== process.env.ADABA_RAG_DEMO_USER_ID) notFound();
  return <RagDemo inOrganisation />;
}
