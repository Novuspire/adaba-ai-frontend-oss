"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { LockKeyhole } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { browserApiRequest } from "@/lib/api/browser";

const receiptSchema = z.object({
  legal_name: z.string().nullable(),
  lawyer_name: z.string().nullable(),
  confirmation_token: z.string().nullable(),
  shared: z.boolean(),
});

export function LegalNameSharing({ caseId, audience, onMessages }: { caseId: string; audience: "survivor" | "lawyer"; onMessages?: () => void }) {
  const [open, setOpen] = useState(false);
  const path = `/api/cases/${caseId}/legal-name`;
  const isSurvivor = audience === "survivor";
  const query = useQuery({
    queryKey: ["private-legal-name", caseId, audience],
    queryFn: async ({ signal }) => receiptSchema.parse(await browserApiRequest(path, { signal, cache: "no-store" })),
    enabled: open,
    gcTime: 0,
    staleTime: 0,
    retry: false,
    refetchInterval: open && !isSurvivor ? 15_000 : false,
  });
  const mutation = useMutation({
    mutationFn: async (token: string | null) => {
      await browserApiRequest(path, token
        ? { method: "PUT", body: JSON.stringify({ confirmation_token: token }) }
        : { method: "DELETE" });
    },
    onSettled: () => query.refetch(),
  });
  const receipt = !query.isError && !query.isFetching ? query.data : null;

  return (
    <section aria-label="Name for legal documents" className="min-w-0 space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5">
      <h2 className="flex items-center gap-2 font-heading text-base font-bold text-foreground">
        <LockKeyhole aria-hidden="true" className="size-4 text-brand-primary" /> Name for legal documents
      </h2>
      {isSurvivor ? <p className="text-sm leading-6 text-muted-foreground">Choose whether to share your legal name privately with your assigned lawyer for this case.</p> : null}
      {!open ? <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        {isSurvivor ? "Review name sharing" : "View name-sharing status"}
      </Button> : <div className="space-y-3 text-sm">
        {query.isPending ? <p role="status">Checking private sharing…</p> : null}
        {query.isError ? <p role="alert">Private sharing details could not be loaded.</p> : null}
        {receipt && isSurvivor ? <>
          {receipt.lawyer_name ? <>
            <p>Share with {receipt.lawyer_name}, your assigned lawyer.</p>
            {receipt.legal_name ? <div className="space-y-2"><label htmlFor={`legal-name-${caseId}`} className="block font-medium">Full legal name</label><Input id={`legal-name-${caseId}`} value={receipt.legal_name} readOnly aria-describedby={`legal-name-hint-${caseId}`} /><p id={`legal-name-hint-${caseId}`} className="text-muted-foreground">Check this name before sharing it. <Link className="underline underline-offset-4" href="/survivor/profile">Edit in profile</Link>.</p></div> :
              <p>Add your legal name in <Link className="underline underline-offset-4" href="/survivor/profile">your profile</Link> to share it.</p>}
            {receipt.shared ? <p role="status">Shared privately with your assigned lawyer.</p> : null}
          </> : <p>You can share your legal name once a lawyer is assigned.</p>}
        </> : null}
        {receipt && !isSurvivor ? <>{receipt.shared && receipt.legal_name ? <div className="space-y-2"><label htmlFor={`legal-name-${caseId}`} className="block font-medium">Shared legal name</label><Input id={`legal-name-${caseId}`} value={receipt.legal_name} readOnly /></div> : <><p className="font-semibold">A legal name has not been shared for this case.</p><p className="text-muted-foreground">The survivor can review name sharing in their case’s Overview.</p></>}</> : null}
        {receipt ? <p className="text-muted-foreground">{isSurvivor ? "Your alias stays on case lists and messages. Sharing your name does not change existing documents or authorize filing." : "Confirm the name with the survivor before filing. Existing drafts are not updated automatically."}</p> : null}
        {mutation.isError ? <p role="alert">{mutation.error instanceof Error ? mutation.error.message : "Your change could not be saved."}</p> : null}
        <div className="flex flex-wrap gap-2">
          {isSurvivor && receipt?.shared ? <Button type="button" variant="outline" disabled={mutation.isPending} onClick={() => mutation.mutate(null)}>Stop sharing name</Button> :
            isSurvivor && receipt?.confirmation_token ? <Button type="button" disabled={mutation.isPending} onClick={() => mutation.mutate(receipt.confirmation_token)}>Share legal name</Button> : null}
          {!isSurvivor && receipt && !receipt.shared && onMessages ? <Button type="button" variant="outline" onClick={onMessages}>Ask in Messages</Button> : null}
          {query.isError ? <Button type="button" variant="outline" onClick={() => void query.refetch()}>Retry</Button> : null}
          <Button type="button" variant="ghost" disabled={mutation.isPending} onClick={() => { setOpen(false); mutation.reset(); }}>Close</Button>
        </div>
      </div>}
    </section>
  );
}
