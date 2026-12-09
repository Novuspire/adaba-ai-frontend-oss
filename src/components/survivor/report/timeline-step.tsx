"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import type { Case } from "@/features/cases/types";
import { CaseChronology } from "@/components/cases/case-chronology";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
export function TimelineStep({ report }: { report: Case }) {
  const router = useRouter();
  const [dirty, setDirty] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(true);
  const reduced = useReducedMotion();
  return <motion.section initial={reduced ? { opacity: 0.9 } : { opacity: 0.9, transform: "translate3d(0,8px,0)" }} animate={{ opacity: 1, transform: "translate3d(0,0,0)" }} transition={{ duration: 0.2 }} className="mx-auto w-full max-w-[784px]">
    <Dialog open={welcomeOpen} onOpenChange={setWelcomeOpen}>
      <DialogContent className="sm:max-w-md" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="text-xl text-brand-primary">Thank you for sharing your story</DialogTitle>
          <DialogDescription className="pt-2 leading-6">Help us put the moments in order, from first to last. Drag a moment up or down, and add a date if you remember.</DialogDescription>
        </DialogHeader>
        <Button className="mt-2 w-full" onClick={() => setWelcomeOpen(false)}>Review my timeline</Button>
      </DialogContent>
    </Dialog>
    <h1 className="font-heading text-3xl font-bold text-brand-primary">Let’s put the pieces together</h1>
    <p className="mt-3 max-w-prose text-sm leading-6 text-muted-foreground">Drag these moments into order. Add a date if you remember.</p>
    <details className="my-6 rounded-xl border border-border bg-card p-4"><summary className="cursor-pointer text-sm font-semibold">Read my story</summary><div className="mt-3 max-h-56 overflow-y-auto whitespace-pre-wrap text-sm leading-6">{report.testimonies.map(item => <p key={item.id}>{item.text}</p>)}</div></details>
    <CaseChronology caseId={report.id} wizard onDirtyChange={setDirty} onContinue={() => router.push(`/survivor/reports/new/evidence?caseId=${report.id}`)} onExit={() => router.push("/survivor/dashboard")} />
    <Link onClick={(event) => { if (dirty && !window.confirm("Leave without saving your timeline changes?")) event.preventDefault(); }} href={`/survivor/reports/new/testimony?caseId=${report.id}`} className={`${buttonVariants({ variant: "outline" })} mt-6`}>Back to my story</Link>
  </motion.section>;
}
