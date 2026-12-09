"use client";
import { useRouter } from "next/navigation";
export function WizardSaveExit() {
  const router = useRouter();
  return <button type="button" onClick={() => {
    const save = document.querySelector<HTMLButtonElement>("[data-save-exit]");
    if (save) save.click();
    else router.push("/survivor/dashboard");
  }} className="min-h-10 rounded-lg px-2 text-sm font-medium text-muted-foreground hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-ring sm:px-3">Save &amp; exit</button>;
}
