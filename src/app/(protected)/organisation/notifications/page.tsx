import type { Metadata } from "next";
import { WorkspaceNotificationsSection } from "@/components/workspace/notifications-section";
import { loadNotifications } from "@/features/workspace/server";
export const metadata: Metadata = { title: "Notifications | Justice Intake", robots: { index: false, follow: false } };
export default async function Page() { return <WorkspaceNotificationsSection {...await loadNotifications("organisation")} />; }
