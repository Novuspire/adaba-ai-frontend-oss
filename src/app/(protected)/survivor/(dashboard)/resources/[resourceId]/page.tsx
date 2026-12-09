import { ExternalLink } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { z } from "zod";
import { authenticatedRequest,requireDashboardAccess } from "@/lib/auth/dal";
import { ApiError } from "@/lib/api/client";
import { resourceSchema } from "@/features/resources/schema";
export default async function ResourcePage({params}:{params:Promise<{resourceId:string}>}){
 await requireDashboardAccess("survivor");const id=z.uuid().safeParse((await params).resourceId);if(!id.success)notFound();
 let item;try{item=resourceSchema.parse(await authenticatedRequest(`/resources/${id.data}`,{cache:"no-store"}));}catch(e){if(e instanceof ApiError&&e.status===404)notFound();throw e;}
 return <article className="mx-auto max-w-3xl px-5 py-8 sm:px-8"><Link href="/survivor/resources" className="text-sm font-semibold text-brand-primary underline underline-offset-4">All resources</Link>
 {item.has_cover?<div className="relative mt-6 aspect-[16/9] overflow-hidden rounded-xl"><Image fill unoptimized src={`/api/resources/${item.id}/files/cover?v=${item.version}`} alt="" className="object-cover" sizes="768px"/></div>:null}
 <h1 className="mt-7 font-heading text-3xl font-bold leading-tight text-brand-primary">{item.title}</h1><p className="mt-3 text-lg leading-7 text-muted-foreground">{item.description}</p>
 {item.kind==="article"?<div className="mt-8 whitespace-pre-wrap break-words text-base leading-8">{item.content}</div>:item.kind==="document"?<a className="mt-8 inline-block rounded-lg bg-brand-primary px-5 py-3 font-semibold text-white" href={`/api/resources/${item.id}/files/document`}>Download {item.filename}</a>:<a className="mt-8 inline-block rounded-lg bg-brand-primary px-5 py-3 font-semibold text-white" href={item.url} target="_blank" rel="noopener noreferrer">Open link <span className="sr-only">in a new tab</span><ExternalLink aria-hidden className="ml-2 inline size-4"/></a>}
 </article>;
}
