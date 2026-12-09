// @vitest-environment jsdom
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { LiveWaveform } from "./live-waveform";
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();});
it("draws a thin line in silence, larger bars for louder audio, and releases the microphone",async()=>{
 const stop=vi.fn(),close=vi.fn(async()=>{});
 const context={setTransform:vi.fn(),clearRect:vi.fn(),fillRect:vi.fn(),beginPath:vi.fn(),roundRect:vi.fn(),fill:vi.fn(),globalAlpha:1,fillStyle:""};
 vi.spyOn(HTMLCanvasElement.prototype,"getContext").mockReturnValue(context as unknown as CanvasRenderingContext2D);
 vi.spyOn(HTMLElement.prototype,"getBoundingClientRect").mockReturnValue({width:240,height:48} as DOMRect);
 let amplitude=0;let frame:FrameRequestCallback=()=>{};
 vi.stubGlobal("requestAnimationFrame",vi.fn((callback:FrameRequestCallback)=>{frame=callback;return 1;}));
 vi.stubGlobal("cancelAnimationFrame",vi.fn());
 vi.stubGlobal("navigator",{mediaDevices:{getUserMedia:vi.fn(async()=>({getTracks:()=>[{stop}]}))}});
 vi.stubGlobal("AudioContext",class {
  createAnalyser(){return {fftSize:256,frequencyBinCount:128,smoothingTimeConstant:0,getByteFrequencyData:(values:Uint8Array)=>values.fill(255),getByteTimeDomainData:(values:Uint8Array)=>values.fill(128+amplitude)};}
  createMediaStreamSource(){return {connect:vi.fn()};} resume=vi.fn(async()=>{});close=close;
 });
 const view=render(<LiveWaveform active height={48}/>);
 await waitFor(()=>expect(context.fillRect).toHaveBeenCalled());
 expect(context.roundRect).not.toHaveBeenCalled();
 amplitude=6;act(()=>frame(1));
 const quietHeight=context.roundRect.mock.calls[0][3] as number;
 context.roundRect.mockClear();amplitude=65;act(()=>frame(2));
 expect(context.roundRect.mock.calls[0][3]).toBeGreaterThan(quietHeight);
 view.rerender(<LiveWaveform active={false}/>);
 expect(stop).toHaveBeenCalledOnce();expect(close).toHaveBeenCalledOnce();
});
it("keeps a static line for reduced motion without opening another microphone stream",()=>{
 vi.stubGlobal("matchMedia",()=>({matches:true}));
 const getUserMedia=vi.fn();vi.stubGlobal("navigator",{mediaDevices:{getUserMedia}});
 render(<LiveWaveform active/>);expect(getUserMedia).not.toHaveBeenCalled();
});
