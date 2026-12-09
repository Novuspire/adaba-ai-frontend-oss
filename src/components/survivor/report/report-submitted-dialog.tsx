"use client";

import { CheckCircle } from "@phosphor-icons/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

export function ReportSubmittedDialog({ open, onProceed, sharingAllowed = false }: { open: boolean; sharingAllowed?: boolean; onProceed: () => void }) {
  const reduceMotion = useReducedMotion();
  const [next, setNext] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) onProceed(); }}>
      <DialogContent showCloseButton={false} className="gap-0 p-7 text-center sm:max-w-[440px] sm:p-8">
        <motion.div
          initial={{ opacity: 0.7, transform: reduceMotion ? "none" : "translate3d(0, 6px, 0)" }}
          animate={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
          transition={{ duration: reduceMotion ? 0.12 : 0.28, ease: [0.23, 1, 0.32, 1] }}
          className="flex flex-col items-center"
        >
          <span className="mb-5 flex size-16 items-center justify-center rounded-full bg-success/10 text-success">
            <CheckCircle aria-hidden="true" weight="fill" className="size-10" />
          </span>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={next ? "return" : "received"} initial={{ opacity: 0.5, y: reduceMotion ? 0 : 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduceMotion ? 0 : 0.2 }}>
              <DialogTitle className="text-balance text-2xl font-bold leading-tight text-brand-primary">{next ? "You don’t have to remember everything today" : "Your report has been received"}</DialogTitle>
              <DialogDescription className="mt-3 leading-6">{next ? "You can add to your story anytime in My Cases → My Testimony." : sharingAllowed ? "The organization has received your report. You’re awaiting a lawyer, and we’ll let you know when one is assigned." : "Your organization will review your report. Sharing with a lawyer remains your choice."}</DialogDescription>
            </motion.div>
          </AnimatePresence>
          <Button className="mt-6 w-full" onClick={() => next ? onProceed() : setNext(true)}>{next ? "Proceed to Dashboard" : "Continue"}</Button>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
}
