import "server-only";
import { z } from "zod";
import { authenticatedRequest, requireDashboardAccess } from "@/lib/auth/dal";
import { ApiError } from "@/lib/api/client";
import { capabilitiesSchema, pageSchema, detailSchema, assigneesSchema, type Dashboard } from "./schemas";
export async function loadFeedback(dashboard: Dashboard, selectedId?: string, requestedScope?: string) {
  await requireDashboardAccess(dashboard);
  try {
    const access = capabilitiesSchema.parse(await authenticatedRequest("/feedback/capabilities"));
    const scope = requestedScope === "mine" ? "mine" : access.can_manage && (dashboard === "organisation" || requestedScope === "inbox") ? "inbox" : "mine";
    const page = pageSchema.parse(await authenticatedRequest(`/feedback?scope=${scope}`));
    const id = selectedId ? z.uuid().parse(selectedId) : page.items[0]?.id;
    const detail = id ? detailSchema.parse(await authenticatedRequest(`/feedback/${id}`)) : null;
    const assignees = detail?.can_manage ? assigneesSchema.parse(await authenticatedRequest(`/feedback/assignees?ticket_id=${detail.id}`)) : [];
    return { page, detail, assignees, canManage: access.can_manage, scope, error: null };
  } catch (error) {
    return { page: null, detail: null, assignees: [], canManage: false, scope: "mine", error: error instanceof ApiError ? error.message : "Feedback could not be loaded. Please retry." };
  }
}
