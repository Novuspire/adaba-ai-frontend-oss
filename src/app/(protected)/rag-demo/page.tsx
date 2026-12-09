import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AuthServiceUnavailable } from "@/components/auth/auth-service-unavailable";
import { ApiError } from "@/lib/api/client";
import { RagDemo } from "@/components/rag/rag-demo";
import { requireCurrentUser } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "RAG Demo | Justice Intake", robots: { index: false, follow: false } };
export default async function RagDemoPage() {
  if (process.env.ADABA_LEGACY_RAG_DEMO_ENABLED !== "true") redirect("/organisation/knowledge");
  let user;
  try {
    user = await requireCurrentUser();
  } catch (error) {
    if (error instanceof ApiError && (error.status >= 500 || error.status === 429)) {
      return <AuthServiceUnavailable />;
    }
    throw error;
  }
  if (user.id !== process.env.ADABA_RAG_DEMO_USER_ID) notFound();
  return <RagDemo />;
}
