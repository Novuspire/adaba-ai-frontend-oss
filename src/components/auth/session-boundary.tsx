"use client";

import { useEffect, useState, type ReactNode } from "react";
import { readSessionRevision, reloadSessionPage } from "@/lib/auth/browser-session";

export function SessionBoundary({ revision, children }: { revision: string | null; children: ReactNode }) {
  const [changed, setChanged] = useState(false);
  useEffect(() => {
    let reloading = false;
    function check(event?: Event) {
      if (!reloading && readSessionRevision() === revision) return;
      // Capture actions before React can submit them with the other account's cookies.
      event?.preventDefault();
      event?.stopImmediatePropagation();
      if (reloading) return;
      reloading = true;
      setChanged(true);
      reloadSessionPage();
    }
    function visible() { if (document.visibilityState === "visible") check(); }
    check();
    const timer = window.setInterval(check, 1000);
    window.addEventListener("focus", check);
    window.addEventListener("pageshow", check);
    document.addEventListener("visibilitychange", visible);
    document.addEventListener("click", check, true);
    document.addEventListener("submit", check, true);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", check);
      window.removeEventListener("pageshow", check);
      document.removeEventListener("visibilitychange", visible);
      document.removeEventListener("click", check, true);
      document.removeEventListener("submit", check, true);
    };
  }, [revision]);
  if (changed) return <p role="status" className="p-6 text-muted-foreground">Your sign-in changed. Updating this page…</p>;
  return children;
}
