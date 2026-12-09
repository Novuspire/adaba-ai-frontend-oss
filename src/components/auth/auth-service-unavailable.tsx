"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function AuthServiceUnavailable() {
  const [retrying, setRetrying] = useState(false);
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-12">
      <section role="alert" className="w-full max-w-md rounded-xl border border-border bg-card p-8">
        <h1 className="font-heading text-2xl font-semibold text-brand-primary-dark">We couldn’t connect</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">Your sign-in couldn’t be checked because the service is taking too long or is temporarily unavailable. Please try again.</p>
        <Button className="mt-6" loading={retrying} loadingText="Reconnecting…" onClick={() => { setRetrying(true); window.location.reload(); }}>Try again</Button>
      </section>
    </main>
  );
}
