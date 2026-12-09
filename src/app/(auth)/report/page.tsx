import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/dal";
import { ApiError } from "@/lib/api/client";
import { AuthServiceUnavailable } from "@/components/auth/auth-service-unavailable";

export default async function ReportEntryPage() {
  let user;
  try {
    user = await getCurrentUser();
  } catch (error) {
    if (error instanceof ApiError && (error.status >= 500 || error.status === 429)) {
      return <AuthServiceUnavailable />;
    }
    throw error;
  }
  redirect(user ? "/survivor/reports/new" : "/login?tab=register&redirectTo=%2Fsurvivor%2Freports%2Fnew");
}
