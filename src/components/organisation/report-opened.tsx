"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { browserApiRequest } from "@/lib/api/browser";

export function ReportOpened({ caseId }: { caseId: string }) {
  const router = useRouter();
  const client = useQueryClient();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    void browserApiRequest(`/api/organisation/cases/${caseId}/opened`, { method: "POST", body: "{}" }).then(async () => {
      await client.invalidateQueries({ queryKey: ["organisation", "overview"] });
      router.refresh();
    }).catch(() => {
      if (active) setError("This report is open, but its status could not be updated.");
    });
    return () => { active = false; };
  }, [caseId, client, router, attempt]);
  return error ? <div role="status" className="flex flex-wrap items-center gap-3 text-sm"><p>{error}</p><Button size="sm" variant="outline" onClick={() => { setError(""); setAttempt(value => value + 1); }}>Retry status update</Button></div> : null;
}
