// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { VoiceDictation } from "./voice-dictation";
vi.mock("@/components/ui/live-waveform", () => ({ LiveWaveform: () => null }));
vi.mock("@/lib/audio/wav", () => ({ recordingToWav: async () => new Blob(["wav"], { type: "audio/wav" }), wavSections: async (wav: Blob) => [wav] }));
let active: FakeRecorder;
const stopTrack = vi.fn();
class FakeRecorder {
  state = "inactive"; mimeType = "audio/webm";
  stream = { getTracks: () => [{ stop: stopTrack }] };
  onstop: (() => void) | null = null;
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  // The harness delivers recorded chunks through this instance.
  // eslint-disable-next-line @typescript-eslint/no-this-alias
  constructor() { active = this; }
  start() { this.state = "recording"; }
  stop() { this.state = "inactive"; this.ondataavailable?.({ data: new Blob(["audio"]) }); this.onstop?.(); }
}
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
function setup() {
  vi.stubGlobal("MediaRecorder", FakeRecorder);
  Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia: vi.fn(async () => ({ getTracks: () => [{ stop: stopTrack }] })) }, configurable: true });
}
const receipt={id:"a1000000-0000-4000-8000-000000000026",case_id:"a2000000-0000-4000-8000-000000000026",status:"queued",transcript:null,ready_at:null,created_at:"2026-11-16T12:00:00Z",href:"/survivor/reports/new/testimony?caseId=a2000000-0000-4000-8000-000000000026",can_retry:false,message:"",sections:[],story_version:0};
it("can close after uploads and durable completion without browser-side transcription polling", async () => {
  setup(); const saved=vi.fn();const close=vi.fn();const busy=vi.fn();
  const fetcher=vi.fn(async(url:string)=>({ok:true,headers:{get:()=>"application/json"},json:async()=>url.endsWith("/complete")?receipt:{id:"section"}}));
  vi.stubGlobal("fetch",fetcher);render(<VoiceDictation onSaved={saved} onClose={close} onBusyChange={busy}/>);
  await userEvent.click(screen.getByRole("button",{name:"Agree and start recording"}));
  await userEvent.click(screen.getByRole("button",{name:"Stop and transcribe"}));
  expect(await screen.findByRole("status")).toHaveTextContent("Recording saved");
  expect(saved).toHaveBeenCalledWith(receipt);
  expect(fetcher.mock.calls).toHaveLength(3);
  expect(fetcher.mock.calls[0][0]).toBe("/api/case-consents/transcription");
  expect(fetcher.mock.calls.every(([url])=>!url.endsWith("/start")&&!url.endsWith("/result"))).toBe(true);
  await userEvent.click(screen.getByRole("button",{name:"Done"}));expect(close).toHaveBeenCalled();
  expect(busy).toHaveBeenLastCalledWith(false);
});
it("keeps the recording for retry and never promises safety after an upload failure", async () => {
  setup();vi.stubGlobal("fetch",vi.fn().mockResolvedValueOnce({ok:true,headers:{get:()=>"application/json"},json:async()=>({})}).mockRejectedValue(new Error("Connection lost")));
  render(<VoiceDictation onSaved={vi.fn()}/>);
  await userEvent.click(screen.getByRole("button",{name:"Agree and start recording"}));act(()=>active.stop());
  expect(await screen.findByRole("alert")).toHaveTextContent("Connection lost");
  expect(screen.queryByText("Recording saved")).not.toBeInTheDocument();
  expect(screen.getByRole("button",{name:"Retry saving"})).toBeEnabled();
});
it("releases the microphone on unmount", async () => {
  setup();vi.stubGlobal("fetch",vi.fn().mockResolvedValue({ok:true,headers:{get:()=>"application/json"},json:async()=>({})}));const view=render(<VoiceDictation onSaved={vi.fn()}/>);
  await userEvent.click(screen.getByRole("button",{name:"Agree and start recording"}));view.unmount();
  await waitFor(()=>expect(active.state).toBe("inactive"));
});
