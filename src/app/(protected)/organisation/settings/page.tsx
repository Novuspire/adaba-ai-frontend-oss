import type { Metadata } from "next";
import { WorkspaceSettingsSection } from "@/components/workspace/settings-section";
import { loadSettings } from "@/features/workspace/server";
export const metadata: Metadata = { title: "Settings | Justice Intake", robots: { index: false, follow: false } };
export default async function Page() { return <WorkspaceSettingsSection {...await loadSettings("organisation")} />; }
