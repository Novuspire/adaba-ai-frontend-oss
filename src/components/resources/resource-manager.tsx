"use client";
import { useState,useEffect } from "react";
import Image from "next/image";
import { Plus,FileText,ExternalLink,BookOpen } from "lucide-react";
import { useQuery,useQueryClient } from "@tanstack/react-query";
import { browserApiRequest } from "@/lib/api/browser";
import { resourceSchema,resourcesSchema,type Resource } from "@/features/resources/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
const empty={title:"",description:"",kind:"article" as Resource["kind"],content:"",url:"",status:"draft" as Resource["status"]};
export function ResourceManager({initial,error}:{initial:Resource[]|null;error:string|null}){
 const client=useQueryClient();const [editing,setEditing]=useState<Resource|null|undefined>(undefined);const [form,setForm]=useState(empty);const [cover,setCover]=useState<File|null>(null);const [document,setDocument]=useState<File|null>(null);const [busy,setBusy]=useState(false);const [notice,setNotice]=useState("");const [preview,setPreview]=useState(false);
 const query=useQuery({queryKey:["managed-resources"],queryFn:async()=>resourcesSchema.parse(await browserApiRequest("/api/resources?manage=true")),initialData:initial??undefined,retry:false});
 function open(item:Resource|null){setEditing(item);setForm(item?{title:item.title,description:item.description,kind:item.kind,content:item.content,url:item.url,status:item.status}:empty);setCover(null);setDocument(null);setNotice("");setPreview(false);}
 async function save(status:Resource["status"]){
  if(!form.title.trim()||!form.description.trim()){setNotice("Add a title and description.");return;}
  if(cover&&cover.size>750000||document&&document.size>2000000){setNotice("Choose a cover under 750 KB and a document under 2 MB.");return;}
  setBusy(true);setNotice("");
  try{const data=new FormData();data.set("metadata",JSON.stringify({...form,status,expected_version:editing?.version??0}));if(cover)data.set("cover",cover);if(document&&form.kind==="document")data.set("document",document);
   resourceSchema.parse(await browserApiRequest(`/api/resources${editing?`/${editing.id}`:""}`,{method:editing?"PUT":"POST",body:data}));
   await client.invalidateQueries({queryKey:["managed-resources"]});await client.invalidateQueries({queryKey:["survivor-resources"]});setEditing(undefined);setNotice(status==="published"?"Resource published for survivors.":status==="archived"?"Resource archived.":"Draft saved. Only staff can see it.");
  }catch(e){setNotice(e instanceof Error?e.message:"Resource could not be saved.");}finally{setBusy(false);}
 }
 return <section className="mx-auto max-w-[1250px] px-5 py-8 sm:px-8"><header className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="font-heading text-3xl font-bold text-brand-primary">Survivor resources</h1><p className="mt-2 text-sm text-muted-foreground">Publish helpful reading, documents and links for survivors.</p></div>{editing===undefined?<Button onClick={()=>open(null)}><Plus className="size-4" aria-hidden/>Add resource</Button>:null}</header>
 {notice?<p role="status" className="mt-5 text-sm">{notice}</p>:null}
 {editing!==undefined?<div className="mt-7 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
 <form onSubmit={e=>{e.preventDefault();void save("draft");}} className="rounded-xl border border-border bg-card p-5 sm:p-7"><fieldset disabled={busy} className="space-y-5"><legend className="mb-5 font-heading text-xl font-bold">{editing?"Edit resource":"New resource"}</legend>
 <label className="block space-y-2 text-sm font-medium"><span>Title</span><Input required maxLength={160} value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label>
 <label className="block space-y-2 text-sm font-medium"><span>Description</span><Textarea required maxLength={600} value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
 <label className="block space-y-2 text-sm font-medium"><span>Resource type</span><select className="min-h-11 w-full rounded-lg border border-border bg-card px-3" value={form.kind} onChange={e=>{setForm({...form,kind:e.target.value as Resource["kind"]});setDocument(null);}}><option value="article">Article</option><option value="document">Downloadable document</option><option value="link">External link</option></select></label>
 {form.kind==="article"?<label className="block space-y-2 text-sm font-medium"><span>Article</span><Textarea className="min-h-64" maxLength={30000} value={form.content} onChange={e=>setForm({...form,content:e.target.value})}/></label>:form.kind==="link"?<label className="block space-y-2 text-sm font-medium"><span>Link address</span><Input type="url" placeholder="https://" value={form.url} onChange={e=>setForm({...form,url:e.target.value})}/></label>:<label className="block space-y-2 text-sm font-medium"><span>Document</span><Input type="file" accept=".pdf,.docx" onChange={e=>setDocument(e.target.files?.[0]??null)}/><span className="block text-xs font-normal text-muted-foreground">{editing?.filename?`Current: ${editing.filename}. `:""}PDF or Word, up to 2 MB.</span></label>}
 <label className="block space-y-2 text-sm font-medium"><span>Cover image (optional)</span><Input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>setCover(e.target.files?.[0]??null)}/><span className="block text-xs font-normal text-muted-foreground">PNG, JPEG or WebP, up to 750 KB.</span></label>
 <div className="flex flex-wrap gap-3 border-t border-border pt-5"><Button type="button" onClick={()=>void save("published")}>{busy?"Saving…":editing?.status==="published"?"Save and publish":"Publish resource"}</Button><Button type="submit" variant="outline">{editing?.status==="published"?"Unpublish and save draft":"Save draft"}</Button><Button type="button" variant="ghost" onClick={()=>setEditing(undefined)}>Cancel</Button>{editing?<Button type="button" variant="ghost" onClick={()=>void save("archived")}>Archive</Button>:null}</div>
 </fieldset></form>
 <aside className="min-w-0"><h2 className="mb-3 font-heading font-semibold">Preview</h2><div>{editing?.has_cover&&!cover?<div className="relative aspect-[16/10] overflow-hidden rounded-xl"><Image fill unoptimized src={`/api/resources/${editing.id}/files/cover?v=${editing.version}`} alt="" sizes="300px" className="object-cover"/></div>:<CoverPreview file={cover}/>}
 <div className="pt-5"><h3 className="break-words font-heading text-lg font-bold leading-6 text-brand-primary">{form.title||"Resource title"}</h3><p className="mt-2 break-words text-sm leading-6 text-muted-foreground">{form.description||"A short description will appear here."}</p><Button type="button" variant="ghost" className="mt-3" onClick={()=>setPreview(!preview)}>{preview?"Close preview":"Preview content"}</Button>{preview?<div className="mt-4 whitespace-pre-wrap break-words border-t border-border pt-4 text-sm leading-7">{form.kind==="article"?form.content||"Your article will appear here.":form.kind==="link"?form.url:document?.name??editing?.filename??"Choose a document."}</div>:null}</div></div><p className="mt-3 text-xs leading-5 text-muted-foreground">Only published resources appear in the survivor library.</p></aside>
 </div>:query.isError||(!query.data&&error)?<div role="alert" className="mt-8"><p>{query.error?.message??error}</p><Button variant="outline" onClick={()=>void query.refetch()}>Retry</Button></div>:<div className="mt-7 overflow-hidden rounded-xl border border-border bg-card"><ul className="divide-y divide-border">{(query.data??[]).map(item=>{const Icon=item.kind==="article"?BookOpen:item.kind==="document"?FileText:ExternalLink;return <li key={item.id} className="flex flex-wrap items-center justify-between gap-4 p-5"><div className="flex min-w-0 flex-1 items-start gap-3"><Icon aria-hidden className="mt-1 size-5 shrink-0 text-brand-primary"/><div className="min-w-0"><h2 className="break-words font-heading font-semibold">{item.title}</h2><p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.description}</p></div></div><div className="flex items-center gap-3"><Badge variant="secondary">{item.status}</Badge><Button variant="outline" onClick={()=>open(item)}>Edit<span className="sr-only"> {item.title}</span></Button></div></li>;})}{!query.data?.length?<li className="p-8 text-sm text-muted-foreground">{query.isPending?"Loading resources…":"No resources yet. Add your first resource to get started."}</li>:null}</ul></div>}
 </section>;
}
function CoverPreview({file}:{file:File|null}){
 // The selected cover is read locally; it is uploaded only when saved.
 const [url,setUrl]=useState<string|null>(null);
 useEffect(()=>{if(!file)return;const reader=new FileReader();reader.onload=()=>setUrl(String(reader.result));reader.readAsDataURL(file);return()=>reader.abort();},[file]);
 return <div className="relative flex aspect-[16/10] items-center justify-center overflow-hidden rounded-xl bg-brand-blue-surface">{file&&url?<Image fill unoptimized src={url} alt="Selected cover preview" className="object-cover" sizes="300px"/>:<BookOpen className="size-10 text-brand-primary" strokeWidth={1.3} aria-hidden/>}</div>;
}
