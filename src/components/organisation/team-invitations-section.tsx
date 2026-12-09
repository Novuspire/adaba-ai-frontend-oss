"use client";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { browserApiRequest } from "@/lib/api/browser";
import {
  invitationsSchema,
  invitationSchema,
  type Invitation,
} from "@/features/invitations/schemas";
export function TeamInvitationsSection({
  initialInvitations,
  initialError,
}: {
  initialInvitations: Invitation[];
  initialError: string | null;
}) {
  const queryClient = useQueryClient();
  const queryKey = ["staff", "invitations"];
  const query = useQuery({
    queryKey,
    queryFn: async ({ signal }) => invitationsSchema.parse(await browserApiRequest("/api/staff/invitations", { signal })),
    initialData: initialError ? undefined : initialInvitations,
    staleTime: 0,
    refetchInterval: 15_000,
    refetchOnWindowFocus: "always",
  });
  const [actionError, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false),
    [email, setEmail] = useState(""),
    [role, setRole] = useState<"organisation" | "lawyer">("lawyer");
  const denied = query.error instanceof ApiError && [401, 403].includes(query.error.status);
  const invitations = denied ? [] : query.data ?? [];
  const error = actionError ?? query.error?.message ?? (!query.data ? initialError : null);
  function setInvitations(update: (rows: Invitation[]) => Invitation[]) {
    queryClient.setQueryData<Invitation[]>(queryKey, (rows) => update(rows ?? []));
  }
  async function reload() {
    setError(null);
    setNotice("");
    await query.refetch();
    await queryClient.invalidateQueries({ queryKey: ["staff", "lawyers"] });
  }
  async function send(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice("");
    try {
      const item = invitationSchema.parse(
        await browserApiRequest("/api/staff/invitations", {
          method: "POST",
          body: JSON.stringify({ email: email.trim(), role }),
        }),
      );
      setInvitations((rows) => [
        item,
        ...rows.filter((row) => row.id !== item.id),
      ]);
      setEmail("");
      setNotice("Invitation email sent.");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Invitation could not be sent.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function change(id: string, action: "resend" | "revoke") {
    setBusy(true);
    setError(null);
    setNotice("");
    try {
      const item = invitationSchema.parse(
        await browserApiRequest(`/api/staff/invitations/${id}/${action}`, {
          method: "POST",
        }),
      );
      setInvitations((rows) => rows.map((row) => (row.id === id ? item : row)));
      setNotice(
        action === "resend"
          ? "New invitation email sent. The previous link is invalid."
          : "Invitation revoked.",
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to update invitation.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="space-y-6 p-5 sm:p-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold">Team</h1>
          <p className="mt-2 text-muted-foreground">
            Invite organization staff and lawyers.
          </p>
        </div>
        <Button
          variant="soft-outline"
          onClick={() => void reload()}
          disabled={busy || query.isFetching}
        >
          Refresh invitations
        </Button>
      </header>
      <form
        onSubmit={send}
        className="space-y-4 rounded-xl border border-border bg-card p-5"
      >
        <h2 className="font-heading text-lg font-semibold">
          Send an invitation
        </h2>
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-56 flex-1">
            <label
              htmlFor="invite-email"
              className="mb-2 block text-sm font-medium"
            >
              Email address
            </label>
            <input
              id="invite-email"
              type="email"
              required
              maxLength={255}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 w-full rounded-md border border-input bg-background px-3"
              disabled={busy}
            />
          </div>
          <div>
            <label
              htmlFor="invite-role"
              className="mb-2 block text-sm font-medium"
            >
              Access
            </label>
            <select
              id="invite-role"
              value={role}
              onChange={(e) => setRole(e.target.value as typeof role)}
              disabled={busy}
              className="h-11 rounded-md border border-input bg-background px-3"
            >
              <option value="lawyer">Lawyer</option>
              <option value="organisation">Organization staff</option>
            </select>
          </div>
          <Button type="submit" disabled={busy}>
            Send invitation
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          Links expire after 72 hours. Lawyers can access only their assigned
          cases.
        </p>
      </form>
      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive p-4 text-destructive"
        >
          {error}
        </p>
      ) : null}
      {notice && !denied ? <p role="status">{notice}</p> : null}
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-left text-sm">
          <caption className="p-5 text-left font-heading text-lg font-semibold">
            Invitations
          </caption>
          <thead className="border-b border-border">
            <tr>
              {["Email", "Access", "Status", "Expires", "Actions"].map(
                (title) => (
                  <th key={title} className="px-5 py-3">
                    {title}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {invitations.map((item) => (
              <tr
                key={item.id}
                className="border-b border-border last:border-0"
              >
                <td className="px-5 py-4">{item.email}</td>
                <td className="px-5 py-4">
                  {item.role === "lawyer" ? "Lawyer" : "Organization staff"}
                </td>
                <td className="px-5 py-4 capitalize">{item.status}</td>
                <td className="px-5 py-4">
                  {new Date(item.expires_at).toLocaleDateString()}
                </td>
                <td className="px-5 py-4">
                  <div className="flex gap-2">
                    {item.status !== "accepted" ? (
                      <>
                        <Button
                          size="sm"
                          variant="soft-outline"
                          disabled={busy}
                          onClick={() => void change(item.id, "resend")}
                        >
                          Resend
                          <span className="sr-only"> to {item.email}</span>
                        </Button>
                        {item.status !== "revoked" ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={busy}
                            onClick={() => void change(item.id, "revoke")}
                          >
                            Revoke
                            <span className="sr-only"> for {item.email}</span>
                          </Button>
                        ) : null}
                      </>
                    ) : (
                      <span className="text-muted-foreground">Accepted</span>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {!invitations.length ? (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-muted-foreground">
                  {error
                    ? "Invitations are unavailable. Try refreshing."
                    : "No invitations yet."}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
