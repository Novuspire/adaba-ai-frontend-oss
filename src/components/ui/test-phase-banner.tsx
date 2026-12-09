/** Shared notice for the public site and every dashboard during testing. */
export function TestPhaseBanner() {
  if (process.env.NEXT_PUBLIC_APP_TEST_MODE === "false") return null;

  return (
    <aside aria-label="Application testing notice" className="border-b border-border bg-brand-warm-surface px-4 py-2 text-center text-xs leading-relaxed text-foreground sm:px-6">
      <strong className="font-semibold">Test version</strong>
      <span> — Please use fictional stories and sample files only. Do not share real personal or sensitive information.</span>
    </aside>
  );
}
