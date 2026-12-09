"use client";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CheckCircleIcon, ClockIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { browserApiRequest } from "@/lib/api/browser";
import {
  profileFields,
  lawyerProfileSchema,
  type LawyerProfile,
} from "@/features/lawyer-profile/schemas";
const profileGroups = [
  { title: "Location", fields: profileFields.slice(0, 2) },
  { title: "Professional details", fields: profileFields.slice(2) },
];

export function LawyerProfileSection({
  initialProfile,
  initialError,
}: {
  initialProfile: LawyerProfile | null;
  initialError: string | null;
}) {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const [profile, setProfile] = useState(initialProfile),
    [error, setError] = useState(initialError),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  async function reload() {
    setBusy(true);
    setError(null);
    try {
      setProfile(
        lawyerProfileSchema.parse(
          await browserApiRequest("/api/legal/profile"),
        ),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Profile could not be loaded.");
    } finally {
      setBusy(false);
    }
  }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    setNotice("");
    try {
      const input = Object.fromEntries(
        profileFields.map((field) => [
          field.name,
          String(form.get(field.name) ?? ""),
        ]),
      );
      const saved = lawyerProfileSchema.parse(
        await browserApiRequest("/api/legal/profile", {
          method: "PUT",
          body: JSON.stringify(input),
        }),
      );
      setProfile(saved);
      setNotice(
        saved.status === "verified"
          ? "Profile complete. You are verified and eligible for new assignments."
          : "Draft saved. Complete the remaining fields to become verified.",
      );
      router.refresh();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Your profile could not be saved.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="mx-auto max-w-4xl space-y-6 p-5 sm:p-8">
      <header>
        <h1 className="font-heading text-3xl font-bold">
          Professional profile
        </h1>
        <p className="mt-2 text-muted-foreground">
          Share your location and professional details with your organization.
        </p>
      </header>
      {error ? (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      ) : null}
      {notice ? <p role="status">{notice}</p> : null}
      {profile ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Verification is based on profile completion.
            </p>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={profile.status}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reducedMotion ? 0.1 : 0.16 }}
                className={
                  profile.status === "verified"
                    ? "inline-flex items-center gap-2 rounded-full bg-organisation-mint px-3 py-2 text-sm font-semibold text-organisation-mint-ink"
                    : "inline-flex items-center gap-2 rounded-full bg-brand-warm-surface px-3 py-2 text-sm font-semibold text-brand-gold-ink"
                }
              >
                {profile.status === "verified" ? (
                  <CheckCircleIcon aria-hidden="true" className="size-4" />
                ) : (
                  <ClockIcon aria-hidden="true" className="size-4" />
                )}
                {profile.status === "verified" ? "Verified" : "Unverified"}
              </motion.span>
            </AnimatePresence>
          </div>
          <form
            id="lawyer-profile-form"
            tabIndex={-1}
            onSubmit={save}
            className="scroll-mt-24 space-y-6 rounded-xl border border-border bg-card p-5 sm:p-6"
          >
            <p className="text-sm text-muted-foreground">
              All six fields are required for verification. You can save a draft
              and return later.
            </p>
            {profileGroups.map((group) => (
              <fieldset key={group.title} className="space-y-4">
                <legend className="mb-4 font-heading text-base font-semibold">
                  {group.title}
                </legend>
                <div className="grid gap-5 sm:grid-cols-2">
                  {group.fields.map((field) => (
                    <label
                      key={field.name}
                      className="block text-sm font-medium"
                    >
                      {field.label}
                      <input
                        name={field.name}
                        defaultValue={profile[field.name]}
                        maxLength={field.max}
                        disabled={busy}
                        className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3 focus-visible:outline-2 focus-visible:outline-ring"
                      />
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
            <Button type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save profile"}
            </Button>
          </form>
        </>
      ) : (
        <Button onClick={() => void reload()} disabled={busy}>
          Reload profile
        </Button>
      )}
    </section>
  );
}
