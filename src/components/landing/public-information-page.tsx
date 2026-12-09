import Link from "next/link";

export function PublicInformationPage({ title, sections, action }: {
  title: string;
  sections: ReadonlyArray<readonly [string, string]>;
  action: { label: string; href: string };
}) {
  return (
    <main id="main-content" className="mx-auto max-w-3xl px-5 py-16 sm:px-8">
      <h1 className="font-heading text-4xl font-semibold text-brand-primary">{title}</h1>
      <div className="mt-8 space-y-7">
        {sections.map(([heading, body]) => (
          <section key={heading}>
            <h2 className="font-heading text-xl font-semibold">{heading}</h2>
            <p className="mt-2 leading-7">{body}</p>
          </section>
        ))}
      </div>
      <Link href={action.href} className="mt-8 inline-block font-semibold text-brand-primary underline underline-offset-4">
        {action.label}
      </Link>
    </main>
  );
}
