"use client";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { loadCaseFile } from "@/features/cases/files";
import { Button } from "@/components/ui/button";
import { PlaybackWaveform } from "@/components/ui/waveform";
const time = (value:number) => `${Math.floor(value/60).toString().padStart(2,"0")}:${Math.floor(value%60).toString().padStart(2,"0")}`;
export function OriginalTestimonyPlayer({caseId,assetId}:{caseId:string;assetId:string}) {
 const audio=useRef<HTMLAudioElement>(null);const [source,setSource]=useState("");const [duration,setDuration]=useState(0);const [position,setPosition]=useState(0);const [playing,setPlaying]=useState(false);const [error,setError]=useState("");const [peaks,setPeaks]=useState<number[]>([]);const reduced=useReducedMotion();
 useEffect(()=>{const controller=new AbortController();let url="";let disposed=false;
 void loadCaseFile(caseId,assetId,controller.signal).then(async blob=>{
 if(disposed)return;url=URL.createObjectURL(blob);setSource(url);
 const context=new AudioContext();try{const buffer=await context.decodeAudioData(await blob.arrayBuffer());const samples=buffer.getChannelData(0);const bars=48;const values=Array.from({length:bars},(_,index)=>{const start=Math.floor(index*samples.length/bars);const end=Math.floor((index+1)*samples.length/bars);let peak=0;for(let i=start;i<end;i++)peak=Math.max(peak,Math.abs(samples[i]));return peak;});if(!disposed)setPeaks(values);}catch{}finally{await context.close();}
 }).catch(failure=>{if(!disposed)setError(failure instanceof Error?failure.message:"Recording could not be loaded.");});
 return()=>{disposed=true;controller.abort();if(url)URL.revokeObjectURL(url);};},[caseId,assetId]);
 return <div><audio ref={audio} src={source||undefined} preload="metadata" onLoadedMetadata={()=>setDuration(Number.isFinite(audio.current?.duration)?audio.current!.duration:0)} onTimeUpdate={()=>setPosition(audio.current?.currentTime??0)} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)} onError={()=>{if(source)setError("This recording format cannot be played in this browser. Download it to listen.");}}/><div className="flex items-center gap-3 rounded-xl border bg-card px-3 py-3 sm:gap-4 sm:px-4"><Button variant="secondary" size="icon" disabled={!source||Boolean(error)} aria-label={playing?"Pause original recording":"Play original recording"} onClick={()=>{if(playing)audio.current?.pause();else void audio.current?.play().catch(()=>setError("Playback could not start. Please try downloading the recording."));}}>{playing?<PauseIcon aria-hidden weight="fill"/>:<PlayIcon aria-hidden weight="fill"/>}</Button><PlaybackWaveform data={peaks.length?peaks:[0]} active={playing} reducedMotion={Boolean(reduced)} className="flex-1"/><span className="font-mono text-xs tabular-nums text-muted-foreground">{time(position)} / {duration?time(duration):"—"}</span></div>{error?<p role="alert" className="mt-2 text-sm text-destructive">{error}</p>:null}</div>;
}
