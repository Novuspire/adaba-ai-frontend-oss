"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion,useReducedMotion } from "motion/react";
import { resourcesSchema,type Resource } from "@/features/resources/schema";
import { browserApiRequest } from "@/lib/api/browser";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ResourceCard } from "./resource-card";
export function ResourceLibrary({initial,error}:{initial:Resource[]|null;error:string|null}){
 const [search,setSearch]=useState("");const reduced=useReducedMotion();
 const query=useQuery({queryKey:["survivor-resources"],queryFn:async()=>resourcesSchema.parse(await browserApiRequest("/api/resources")),initialData:initial??undefined,retry:false});
 const items=(query.data??[]).filter(item=>`${item.title} ${item.description}`.toLowerCase().includes(search.toLowerCase()));
 return <section className="mx-auto max-w-[1390px] px-5 py-8 sm:px-8 lg:px-10"><header className="flex flex-wrap items-end justify-between gap-5"><div><h1 className="font-heading text-3xl font-bold text-brand-primary">Resources</h1><p className="mt-2 text-sm text-muted-foreground">Helpful reading, guides and practical support.</p></div><Input aria-label="Search resources" placeholder="Search resources" value={search} onChange={e=>setSearch(e.target.value)} className="w-full sm:w-72"/></header>
 {query.isError||(!query.data&&error)?<div role="alert" className="mt-8 space-y-3"><p>{query.error?.message??error}</p><Button variant="outline" onClick={()=>void query.refetch()}>Retry</Button></div>:<motion.div initial={{opacity:0.8}} animate={{opacity:1}} transition={{duration:reduced?0.1:0.25}} className="mt-8 grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">{items.map(item=><ResourceCard key={item.id} item={item}/>)}{!items.length?<p className="col-span-full py-12 text-sm text-muted-foreground">{query.isPending?"Loading resources…":search?"No resources match your search.":"Resources will appear here when the organization publishes them."}</p>:null}</motion.div>}
 </section>;
}
