import { authenticatedRequest } from "@/lib/auth/dal";
import { caseThread } from "@/features/case-messaging/schemas";
import { requireDashboardAccess } from "@/lib/auth/dal";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LiveCaseDetailPage } from "@/components/survivor/cases/live-case-detail-page";
import { z } from "zod";
import { DashboardServiceError } from "@/components/survivor/dashboard-service-error";
import { getCase } from "@/features/cases/server";
import { caseSnapshotSchema } from "@/features/cases/narrative";
import { ApiError } from "@/lib/api/client";
import { uuidSchema } from "@/lib/api/schemas";

export const metadata: Metadata = { title: "Your report | Justice Intake" };
export default async function SurvivorCasePage({ params, searchParams }: { params: Promise<{ caseId: string }>; searchParams: Promise<{ tab?: string | string[] }> }) {
  const user = await requireDashboardAccess("survivor");
  const requestedTab = (await searchParams).tab;
  const initialTab = requestedTab === "testimony" ? "testimony" : requestedTab === "timeline" ? "timeline" : requestedTab === "messages" ? "messages" : "overview";
  const parsed = uuidSchema.safeParse((await params).caseId);
  if (!parsed.success) notFound();
  let report;
  try { report = await getCase(parsed.data); }
  catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    if (error instanceof ApiError && error.status >= 500) return <DashboardServiceError />;
    throw error;
  }
  let communication;
  if (report.status !== "draft") {
    try { communication = caseThread.parse(await authenticatedRequest(`/cases/${report.id}/communication`)); } catch {}
  }
  let workspace;
  let workspaceUnavailable = false;
  try {
    workspace = caseSnapshotSchema.extend({ alias: z.string().optional(), advisor: z.object({ name: z.string() }).nullable(), submitted_at: z.string().nullable() }).parse(
      await authenticatedRequest(`/cases/${report.id}/survivor-workspace`));
  } catch { workspaceUnavailable = true; }
  return <LiveCaseDetailPage key={`${report.id}-${initialTab}`} initialTab={initialTab} report={report} viewerId={user.id} initialThread={communication}
    survivorAlias={workspace?.alias ?? user.survivor_alias} advisorName={workspace ? workspace.advisor?.name ?? null : undefined} submittedAt={workspace?.submitted_at}
    initialSnapshot={workspace && { case_snapshot: workspace.case_snapshot, summary_status: workspace.summary_status }} workspaceUnavailable={workspaceUnavailable} />;
}
