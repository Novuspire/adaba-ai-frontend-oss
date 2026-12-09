import Image from "next/image";
import Link from "next/link";

import { DocumentContents } from "./document-contents";

type DocumentBlock =
  | { kind: "paragraph" | "subheading"; text: string }
  | { kind: "definition-list"; items: readonly { label: string; description: string }[] }
  | { kind: "list"; items: readonly string[]; ordered?: boolean };

type Section = {
  id: string;
  heading: string;
  blocks: readonly DocumentBlock[];
  illustration?: { src: string; layout: "alongside" | "panoramic" };
};

const sectionHeading = "scroll-mt-48 font-heading leading-snug font-bold tracking-[-0.02em] text-brand-primary lg:scroll-mt-36";

function DocumentBody({ blocks }: { blocks: readonly DocumentBlock[] }) {
  return blocks.map((block, index) => {
    if (block.kind === "definition-list") {
      return (
        <dl key={index} className="divide-y divide-border border-y border-border">
          {block.items.map(({ label, description }) => (
            <div key={label} className="grid gap-1.5 py-4 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)] sm:gap-6 sm:py-5">
              <dt className="font-heading font-bold leading-snug text-brand-primary">{label}</dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
      );
    }
    if (block.kind === "list") {
      const List = block.ordered ? "ol" : "ul";
      return (
        <List key={index} className={`ml-5 space-y-2 pl-1 marker:text-brand-interactive ${block.ordered ? "list-decimal" : "list-disc"}`}>
          {block.items.map((item, itemIndex) => <li key={itemIndex}>{item}</li>)}
        </List>
      );
    }
    if (block.kind === "subheading") {
      return <h3 key={index} className="pt-3 font-heading text-lg font-bold text-brand-primary-dark">{block.text}</h3>;
    }
    return <p key={index} className="whitespace-pre-line">{block.text}</p>;
  });
}

function DocumentSection({ id, heading, blocks, illustration }: Section) {
  if (!illustration) {
    return (
      <section aria-labelledby={id} className="space-y-4 border-t border-border pt-6">
        <h2 id={id} tabIndex={-1} className={`${sectionHeading} text-xl sm:text-2xl`}>{heading}</h2>
        <DocumentBody blocks={blocks} />
      </section>
    );
  }

  const panoramic = illustration.layout === "panoramic";
  return (
    <section
      aria-labelledby={id}
      className={panoramic
        ? "overflow-hidden rounded-2xl bg-brand-blue-surface"
        : "grid gap-5 rounded-2xl bg-brand-warm-surface p-5 sm:p-7 md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]"}
    >
      <div className={panoramic ? "space-y-4 p-5 sm:p-8" : "space-y-4"}>
        <h2 id={id} tabIndex={-1} className={`${sectionHeading} text-2xl sm:text-3xl`}>{heading}</h2>
        <DocumentBody blocks={blocks} />
      </div>
      <div
        aria-hidden="true"
        className={panoramic
          ? "relative aspect-[16/9] w-full sm:aspect-[5/2]"
          : "relative aspect-[3/2] overflow-hidden rounded-xl md:aspect-auto md:min-h-64"}
      >
        <Image
          src={illustration.src}
          alt=""
          fill
          sizes={panoramic ? "(min-width: 1280px) 720px, (min-width: 1024px) 65vw, 100vw" : "(min-width: 768px) 320px, 100vw"}
          className={panoramic ? "object-cover object-[50%_56%]" : "object-cover object-[43%_center]"}
        />
      </div>
    </section>
  );
}

export function PublicDocumentPage({ title, sections, subtitle, intro, metadata, heroImage, related }: {
  title: string;
  sections: readonly Section[];
  subtitle?: string;
  intro?: readonly DocumentBlock[];
  metadata?: readonly string[];
  heroImage?: string;
  related: { label: string; href: string };
}) {
  return (
    <main id="main-content" className="bg-background text-brand-primary-dark">
      <header className={`relative isolate overflow-hidden ${heroImage ? "bg-brand-warm-surface" : "bg-brand-blue-surface"}`}>
        {heroImage && (
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-44 mask-[linear-gradient(to_bottom,transparent,black_30%)] md:inset-y-0 md:left-auto md:h-auto md:w-1/2 md:mask-[linear-gradient(to_right,transparent,black_42%)]">
            <Image
              src={heroImage}
              alt=""
              fill
              loading="eager"
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover object-[65%_55%] md:object-right"
            />
          </div>
        )}
        <div className={`mx-auto max-w-6xl px-5 pt-12 sm:px-8 sm:pt-16 lg:px-12 ${heroImage ? "pb-48 md:pb-16" : "pb-12 sm:pb-16"}`}>
          <div className={heroImage ? "max-w-[39rem] md:max-w-[54%]" : "max-w-[39rem]"}>
            <h1 className="font-heading text-[2.5rem] leading-tight font-bold tracking-[-0.035em] text-brand-primary sm:text-5xl lg:text-6xl">{title}</h1>
            {subtitle && <p className="mt-4 text-xl leading-relaxed font-medium sm:text-2xl">{subtitle}</p>}
            {metadata && (
              <div className="mt-5 space-y-3 text-sm leading-6">
                <p className="font-semibold">Draft for review</p>
                <ul className="flex flex-wrap gap-x-5 gap-y-1">
                  {metadata.map(line => <li key={line}>{line}</li>)}
                </ul>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-8 px-5 pt-8 pb-16 sm:px-8 lg:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] lg:gap-12 lg:px-12 lg:pt-12">
        <DocumentContents sections={sections.map(({ id, heading }) => ({ id, heading }))} />
        <article className="max-w-[68ch] min-w-0 space-y-9 text-base leading-7 break-words sm:text-lg sm:leading-8">
          {intro && (
            <div className="space-y-4 [&>p:first-child]:font-heading [&>p:first-child]:text-xl [&>p:first-child]:leading-relaxed [&>p:first-child]:font-semibold [&>p:first-child]:text-brand-primary sm:[&>p:first-child]:text-2xl">
              <DocumentBody blocks={intro} />
            </div>
          )}
          {sections.map(section => <DocumentSection key={section.id} {...section} />)}
          <div className="border-t border-border pt-6">
            <Link href={related.href} className="font-semibold text-brand-primary underline decoration-brand-interactive underline-offset-4">
              {related.label}
            </Link>
          </div>
        </article>
      </div>
    </main>
  );
}
