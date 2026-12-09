"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import { useRef } from "react";

export function TranscriptionProgress({ phase }: { phase: "uploading" | "queued" | "processing" }) {
  const icon = useRef<HTMLSpanElement>(null);
  const inView = useInView(icon);
  const reducedMotion = useReducedMotion();
  const animate = inView && !reducedMotion;
  const title = phase === "uploading" ? "Saving your recording…" : phase === "queued" ? "Recording queued for transcription…" : "Transcribing your recording…";

  return (
    <div role="status" className="flex items-center gap-3 text-brand-primary">
      <span ref={typeof IntersectionObserver === "undefined" ? undefined : icon} aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center gap-1 rounded-lg bg-brand-primary/10">
        {[12, 21, 15, 9].map((height, index) => (
          <motion.span
            key={index}
            className="w-0.5 rounded-full bg-current"
            style={{ height }}
            animate={{ scaleY: animate ? [0.55, 1, 0.55] : 1 }}
            transition={animate ? { duration: 1.15, delay: index * 0.12, repeat: Infinity, ease: "easeInOut" } : { duration: 0 }}
          />
        ))}
      </span>
      <span>
        <span className="block text-sm font-semibold">{title}</span>
        <span className="block text-xs leading-5 text-muted-foreground">
          {phase === "uploading" ? "Keep this page open until your recording is saved." : "You can continue while we prepare your transcript."}
        </span>
      </span>
    </div>
  );
}
