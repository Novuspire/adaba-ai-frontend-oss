import type { Metadata } from "next";
import { loadFeedback } from "@/features/feedback/server";
import { FeedbackWorkspaceSection } from "@/components/feedback/feedback-workspace-section";
export const metadata: Metadata = { title: "Feedback | Justice Intake", robots: { index: false, follow: false } };
export default async function FeedbackPage({ searchParams }: { searchParams: Promise<{ ticket?: string; scope?: string }> }) {
  const params = await searchParams;
  const data = await loadFeedback("organisation", params.ticket, params.scope);
  return <FeedbackWorkspaceSection key={`${data.scope}:${data.detail?.id || "empty"}`} dashboard="organisation" initialPage={data.page} initialDetail={data.detail} initialAssignees={data.assignees} canManage={data.canManage} initialScope={data.scope} initialError={data.error} />;
}
