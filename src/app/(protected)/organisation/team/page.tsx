import { LawyerVerificationSection } from "@/components/organisation/lawyer-verification-section";
import {
  lawyerMembersSchema,
  type LawyerMember,
} from "@/features/lawyer-profile/schemas";
import type { Metadata } from "next";
import { requireDashboardAccess, authenticatedRequest } from "@/lib/auth/dal";
import { invitationsSchema } from "@/features/invitations/schemas";
import { TeamInvitationsSection } from "@/components/organisation/team-invitations-section";
export const metadata: Metadata = {
  title: "Team | Justice Intake",
  robots: { index: false, follow: false },
};
export default async function TeamPage() {
  await requireDashboardAccess("organisation");
  let invitations: ReturnType<typeof invitationsSchema.parse> = [];
  let error: string | null = null;
  try {
    invitations = invitationsSchema.parse(
      await authenticatedRequest("/staff/invitations"),
    );
  } catch (failure) {
    error =
      failure instanceof Error
        ? failure.message
        : "Invitations could not be loaded.";
  }
  let lawyers: LawyerMember[] = [];
  let profileError: string | null = null;
  try {
    lawyers = lawyerMembersSchema.parse(
      await authenticatedRequest("/staff/lawyers"),
    );
  } catch (e) {
    profileError =
      e instanceof Error ? e.message : "Profiles could not be loaded.";
  }
  return (
    <>
      <TeamInvitationsSection
        initialInvitations={invitations}
        initialError={error}
      />
      <LawyerVerificationSection
        initialLawyers={lawyers}
        initialError={profileError}
      />
    </>
  );
}
