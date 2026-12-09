import type { ReportedConduct as ConductItems } from "@/features/preparation/reported-conduct";

export function ReportedConduct({ items }: { items: ConductItems }) {
  if (!items.length) return null;

  return (
    <section aria-label="Reported conduct">
      <h3 className="font-heading text-sm font-semibold text-foreground">Reported conduct</h3>
      <ul className="mt-2 grid gap-2">
        {items.map(({ label, text }, index) => (
          <li key={`${index}-${label}`} className="text-sm leading-5">
            <p className="font-semibold text-foreground">{label}</p>
            <p className="mt-0.5 text-muted-foreground">{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
