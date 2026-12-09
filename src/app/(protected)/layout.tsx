import type { ReactNode } from "react";

import { AuthServiceUnavailable } from "@/components/auth/auth-service-unavailable";
import { ApiError } from "@/lib/api/client";
import { ReactQueryProvider } from "@/components/providers/react-query-provider";
import { requireCurrentUser } from "@/lib/auth/dal";
import { getSessionRevision } from "@/lib/auth/session";
import { SessionBoundary } from "@/components/auth/session-boundary";

export default async function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  let user;
  try {
    user = await requireCurrentUser();
  } catch (error) {
    if (error instanceof ApiError && (error.status >= 500 || error.status === 429)) {
      return <AuthServiceUnavailable />;
    }
    throw error;
  }

  return (
    <SessionBoundary key={`${user.id}:${user.role}`} revision={await getSessionRevision()}>
    <ReactQueryProvider scope={user.id}>
      {children}
    </ReactQueryProvider>
    </SessionBoundary>
  );
}
