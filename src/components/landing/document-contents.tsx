"use client";

import { useEffect, useState } from "react";

export function DocumentContents({ sections }: {
  sections: { id: string; heading: string }[];
}) {
  const [expanded, setExpanded] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    const headings = sections.map(({ id }) => document.getElementById(id)).filter(heading => heading !== null);
    if (!headings.length) return;

    let frame = 0;
    function updateCurrentSection() {
      frame = 0;
      const readingLine = (Number.parseFloat(getComputedStyle(headings[0]).scrollMarginTop) || 0) + 40;
      const last = headings[headings.length - 1];
      const atBottom = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const current = headings.findLast(heading => heading.getBoundingClientRect().top <= readingLine);
      setActiveId(atBottom ? last.id : current?.id ?? null);
    }

    function scheduleUpdate() {
      if (!frame) frame = window.requestAnimationFrame(updateCurrentSection);
    }

    scheduleUpdate();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    window.addEventListener("hashchange", scheduleUpdate);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      window.removeEventListener("hashchange", scheduleUpdate);
    };
  }, [sections]);

  return (
    <nav aria-label="On this page" className="self-start border-y border-border py-3 lg:sticky lg:top-36 lg:max-h-[calc(100dvh-10rem)] lg:overflow-y-auto lg:border-y-0 lg:py-0">
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls="document-contents"
        onClick={() => setExpanded(value => !value)}
        className="flex min-h-11 w-full items-center justify-between gap-3 py-2 text-left font-heading font-bold text-brand-primary lg:hidden"
      >
        On this page
        <span aria-hidden="true" className="text-sm font-medium">{expanded ? "Hide" : "Show"}</span>
      </button>
      <p className="hidden font-heading font-bold text-brand-primary lg:block">On this page</p>
      <ul id="document-contents" className={`${expanded ? "block" : "hidden"} mt-2 space-y-1 lg:block`}>
        {sections.map(({ id, heading }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={activeId === id ? "location" : undefined}
              className="block min-h-11 rounded-md px-3 py-2.5 text-sm leading-snug text-brand-primary underline-offset-4 transition-colors hover:bg-brand-blue-surface/60 hover:underline focus-visible:outline-2 aria-[current=location]:bg-brand-blue-surface aria-[current=location]:font-semibold aria-[current=location]:text-brand-primary-dark motion-reduce:transition-none lg:min-h-0 lg:py-2"
            >
              {heading}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
