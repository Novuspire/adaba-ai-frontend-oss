"use client";
import { Button } from "@/components/ui/button";
import { useStaffLawyers } from "@/features/lawyer-profile/queries";
import { ApiError } from "@/lib/api/client";
import {
  profileFields,
  type LawyerMember,
} from "@/features/lawyer-profile/schemas";
export function LawyerVerificationSection({
  initialLawyers,
  initialError,
}: {
  initialLawyers: LawyerMember[];
  initialError: string | null;
}) {
  const query = useStaffLawyers(initialLawyers, initialError);
  const error = query.error?.message ?? (!query.data ? initialError : null);
  const denied = query.error instanceof ApiError && [401, 403].includes(query.error.status);
  const lawyers = denied ? [] : query.data ?? [];
  return (
    <section className="space-y-4 px-5 pb-8 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-semibold">
            Lawyer profiles
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Verified profiles are complete and eligible for case assignment.
          </p>
        </div>
        <Button
          variant="soft-outline"
          onClick={() => void query.refetch()}
          disabled={query.isFetching}
        >
          Refresh profiles
        </Button>
      </header>
      {error ? (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      ) : null}
      <div className="space-y-3">
        {lawyers.map((lawyer) => (
          <details
            key={lawyer.id}
            className="rounded-xl border border-border bg-card p-5"
          >
            <summary className="cursor-pointer">
              <span className="font-semibold">{lawyer.name}</span>
              <span className="ml-3 text-sm">
                {lawyer.profile.status === "verified"
                  ? "Verified"
                  : "Unverified"}
              </span>
              <span className="mt-1 block text-sm text-muted-foreground">
                {[
                  lawyer.profile.professional_title,
                  lawyer.profile.city,
                  lawyer.profile.country,
                ]
                  .filter(Boolean)
                  .join(" · ") || "Profile not completed"}
              </span>
            </summary>
            <p className="mt-4 text-sm">{lawyer.email}</p>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              {profileFields.map((field) => (
                <div key={field.name}>
                  <dt className="text-muted-foreground">{field.label}</dt>
                  <dd className="mt-1 break-words">
                    {lawyer.profile[field.name] || "Not provided"}
                  </dd>
                </div>
              ))}
            </dl>
          </details>
        ))}
        {!lawyers.length && !error ? (
          <p className="rounded-xl border border-border p-5 text-muted-foreground">
            Lawyers will appear here after accepting an invitation.
          </p>
        ) : null}
      </div>
    </section>
  );
}
