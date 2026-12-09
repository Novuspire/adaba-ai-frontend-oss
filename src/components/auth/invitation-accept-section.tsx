"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { browserApiRequest } from "@/lib/api/browser";
import { previewSchema, acceptedSchema } from "@/features/invitations/schemas";
type Preview = z.infer<typeof previewSchema>;
export function InvitationAcceptSection() {
  const token = useRef("");
  const [preview, setPreview] = useState<Preview | null>(null),
    [error, setError] = useState<string | null>(null),
    [busy, setBusy] = useState(true),
    [accepted, setAccepted] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const value =
      new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
    // The fragment is never sent in page URLs, access logs or referrers.
    token.current = value;
    browserApiRequest("/api/invitations/preview", {
      method: "POST",
      body: JSON.stringify({ token: value }),
      signal: controller.signal,
    })
      .then((result) => {
        if (!controller.signal.aborted) setPreview(previewSchema.parse(result));
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          setError(
            !value
              ? "Open the invitation link from your email."
              : e instanceof Error
                ? e.message
                : "Invitation could not be checked.",
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, []);
  async function accept(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!preview) return;
    const form = new FormData(event.currentTarget);
    setError(null);
    const password = String(form.get("password") ?? "");
    if (!preview.existing_account && password !== form.get("confirmPassword")) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      acceptedSchema.parse(
        await browserApiRequest("/api/invitations/accept", {
          method: "POST",
          body: JSON.stringify({
            token: token.current,
            ...(!preview.existing_account
              ? {
                  first_name: form.get("firstName"),
                  last_name: form.get("lastName"),
                  password,
                }
              : {}),
          }),
        }),
      );
      setAccepted(true);
      token.current = "";
      window.history.replaceState(null, "", window.location.pathname);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Invitation could not be accepted.",
      );
    } finally {
      setBusy(false);
    }
  }
  const login =
    preview?.role === "lawyer" ? "/login/lawyer" : "/login/organisation";
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
      <section className="w-full max-w-lg space-y-6 rounded-2xl border border-border bg-card p-6 sm:p-8">
        <Link href="/" className="font-heading text-xl font-semibold">
          Justice Intake
        </Link>
        <h1 className="font-heading text-2xl font-bold">
          {accepted ? "Invitation accepted" : "Join your team"}
        </h1>
        {error ? (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        ) : null}
        {accepted ? (
          <>
            <p>
              Your{" "}
              {preview?.role === "lawyer" ? "lawyer" : "organization staff"}{" "}
              access is ready.
            </p>
            {preview?.role === "lawyer" ? (
              <p>
                Complete your professional profile after signing in to become
                eligible for case assignments.
              </p>
            ) : null}
            <Link
              href={login}
              className="font-medium text-brand-primary underline"
            >
              Continue to sign in
            </Link>
          </>
        ) : preview ? (
          <form onSubmit={accept} className="space-y-4">
            <p>
              You’re invited as{" "}
              {preview.role === "lawyer" ? "a lawyer" : "organization staff"}{" "}
              using {preview.email_hint}.
            </p>
            {preview.existing_account ? (
              <p className="text-sm text-muted-foreground">
                Sign in with the invited email, then reopen this invitation and
                accept. Your current password stays the same.{" "}
                <Link href="/login" className="underline">
                  Sign in
                </Link>
              </p>
            ) : (
              <>
                <label className="block text-sm font-medium">
                  First name
                  <input
                    name="firstName"
                    required
                    maxLength={100}
                    autoComplete="given-name"
                    className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3"
                    disabled={busy}
                  />
                </label>
                <label className="block text-sm font-medium">
                  Last name
                  <input
                    name="lastName"
                    required
                    maxLength={100}
                    autoComplete="family-name"
                    className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3"
                    disabled={busy}
                  />
                </label>
                <label className="block text-sm font-medium">
                  Password
                  <input
                    type="password"
                    name="password"
                    required
                    minLength={10}
                    maxLength={72}
                    autoComplete="new-password"
                    className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3"
                    disabled={busy}
                  />
                </label>
                <label className="block text-sm font-medium">
                  Confirm password
                  <input
                    type="password"
                    name="confirmPassword"
                    required
                    minLength={10}
                    maxLength={72}
                    autoComplete="new-password"
                    className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3"
                    disabled={busy}
                  />
                </label>
                <p className="text-sm text-muted-foreground">
                  Use at least 10 characters.
                </p>
              </>
            )}
            <Button type="submit" disabled={busy}>
              {busy ? "Accepting…" : "Accept invitation"}
            </Button>
          </form>
        ) : busy ? (
          <p role="status">Checking invitation…</p>
        ) : null}
      </section>
    </main>
  );
}
