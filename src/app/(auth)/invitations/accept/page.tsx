import type { Metadata } from "next";
import { InvitationAcceptSection } from "@/components/auth/invitation-accept-section";
export const metadata: Metadata = {
  title: "Accept invitation | Justice Intake",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default function InvitationAcceptPage() {
  return <InvitationAcceptSection />;
}
