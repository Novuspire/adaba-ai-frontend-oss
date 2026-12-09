import {
  CheckIcon,
  HeartIcon,
  LightbulbIcon,
} from "@phosphor-icons/react/dist/ssr";

import { Card } from "@/components/ui/card";

const benefits = [
  {
    title: "Keeps your events in order",
    detail: "Helps you and your legal team see the full picture.",
  },
  {
    title: "Helps your legal team understand what happened",
    detail: "Your timeline makes it easier to prepare and support your case.",
  },
  {
    title: "You can update it anytime",
    detail:
      "If something is missing or needs to be corrected, you're in control.",
  },
];

export function TimelineHelpPanel({ readOnly = false }: { readOnly?: boolean }) {
  return (
    <Card className="h-fit gap-0 rounded-xl px-5 py-6 shadow-none ring-border sm:px-6">
      <div className="flex items-center gap-3">
        <span className="flex size-9 items-center justify-center rounded-full bg-brand-blue-surface text-brand-primary">
          <LightbulbIcon aria-hidden="true" className="size-5" />
        </span>
        <h2 className="font-heading text-base font-bold">
          How this timeline helps
        </h2>
      </div>
      <ul className="mt-6 space-y-5">
        {benefits.filter(item => !readOnly || item.title !== "You can update it anytime").map(({ title, detail }) => (
          <li key={title} className="flex items-start gap-3">
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-success text-white">
              <CheckIcon aria-hidden="true" weight="bold" className="size-3" />
            </span>
            <div>
              <p className="font-heading text-sm font-bold leading-5">
                {title}
              </p>
              <p className="mt-0.5 text-sm leading-5 text-muted-foreground">
                {detail}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex items-center gap-3 border-t pt-5">
        <HeartIcon
          aria-hidden="true"
          className="size-7 shrink-0 text-brand-primary"
        />
        <div>
          <p className="font-heading text-sm font-bold">Your story matters.</p>
          <p className="text-xs text-muted-foreground">
            We&apos;re here to support you.
          </p>
        </div>
      </div>
    </Card>
  );
}
