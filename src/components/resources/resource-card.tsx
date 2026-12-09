import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BookOpen, Download, ExternalLink, FileText } from "lucide-react";
import type { Resource } from "@/features/resources/schema";

/** Image-led resource entry: the copy sits directly on the library canvas. */
export function ResourceCard({ item }: { item: Resource }) {
  const Icon = item.kind === "article" ? BookOpen : item.kind === "document" ? FileText : ExternalLink;
  const detailHref = `/survivor/resources/${item.id}`;
  return (
    <article className="group min-w-0">
      <Link href={detailHref} aria-label={`View ${item.title}`} className="relative block aspect-[16/10] overflow-hidden rounded-xl bg-brand-blue-surface outline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">
        {item.has_cover ? (
          <Image src={`/api/resources/${item.id}/files/cover?v=${item.version}`} alt="" fill unoptimized sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw" className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.025] motion-reduce:transform-none motion-reduce:transition-none" />
        ) : (
          <div className="flex h-full items-center justify-center"><Icon className="size-12 text-brand-primary" strokeWidth={1.2} aria-hidden /></div>
        )}
      </Link>
      <div className="pt-4">
        <h2 className="max-w-[30ch] font-heading text-lg font-bold leading-6 tracking-[-0.01em] text-brand-primary">
          <Link href={detailHref} className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">{item.title}</Link>
        </h2>
        <p className="mt-2 max-w-[52ch] text-sm leading-6 text-muted-foreground">{item.description}</p>
        {item.kind === "link" ? (
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">Open link<ExternalLink className="size-4" aria-hidden /><span className="sr-only"> (opens in a new tab)</span></a>
        ) : item.kind === "document" ? (
          <a href={`/api/resources/${item.id}/files/document`} className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">Download document<Download className="size-4" aria-hidden /></a>
        ) : (
          <Link href={detailHref} className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">Read article<ArrowUpRight className="size-4" aria-hidden /></Link>
        )}
      </div>
    </article>
  );
}
