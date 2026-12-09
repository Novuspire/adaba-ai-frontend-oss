// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import { RecordingsPanel } from "./recordings-panel";
import { recordingsKey } from "@/features/transcription/api";
const request=vi.hoisted(()=>vi.fn());
vi.mock("@/lib/api/browser",()=>({browserApiRequest:request}));
afterEach(()=>{cleanup();request.mockReset();});
const caseId="a2000000-0000-4000-8000-000000000026";
const recording={id:"a1000000-0000-4000-8000-000000000026",case_id:caseId,status:"ready",transcript:"First fictional event.",ready_at:"2026-11-16T12:00:00Z",created_at:"2026-11-16T12:00:00Z",href:"/survivor/reports/new/testimony?caseId="+caseId,can_retry:false,message:"",sections:[]};
function mount(selectedCase: string | null = caseId){const client=new QueryClient({defaultOptions:{queries:{retry:false},mutations:{retry:false}}});return {...render(<QueryClientProvider client={client}><RecordingsPanel caseId={selectedCase ?? undefined} expectedVersion={1} baseText="Already typed." /></QueryClientProvider>),client};}
it("recovers a ready transcript after a fresh page load and appends reviewed text",async()=>{
 request.mockImplementation(async(path:string)=>path.endsWith("/apply")?{recording:{...recording,status:"applied"},story:{version:2,can_edit:true,current_text:"Already typed.\n\nCorrected fictional event.",pending_text:"Already typed.\n\nCorrected fictional event.",confirmed:false,history:[]}}:{items:[recording]});
 mount();await screen.findByText("Your transcript is ready");
 await userEvent.click(screen.getByRole("button",{name:"Review transcript"}));
 const text=screen.getByRole("textbox",{name:"Review saved transcript"});await userEvent.clear(text);await userEvent.type(text,"Corrected fictional event.");
 await userEvent.click(screen.getByRole("button",{name:"Add to my story"}));
 expect(request).toHaveBeenCalledWith(expect.stringContaining("/apply"),expect.objectContaining({body:JSON.stringify({text:"Corrected fictional event.",expected_version:1,base_text:"Already typed."}),method:"POST"}));
});
it("keeps edited transcript visible when the story changed elsewhere",async()=>{
 request.mockImplementation(async(path:string)=>{if(path.endsWith("/apply"))throw new Error("Your story changed in another window.");return {items:[recording]};});
 mount();await userEvent.click(await screen.findByRole("button",{name:"Review transcript"}));
 await userEvent.type(screen.getByRole("textbox",{name:"Review saved transcript"})," Keep my changes.");
 await userEvent.click(screen.getByRole("button",{name:"Add to my story"}));
 expect(await screen.findByRole("alert")).toHaveTextContent("Your story changed");
 expect(screen.getByRole("textbox")).toHaveValue("First fictional event. Keep my changes.");
});
it("announces completion without moving focus or reopening review on refresh",async()=>{
 request.mockResolvedValue({items:[{...recording,status:"processing",transcript:null}]});
 const {client}=mount();
 expect(await screen.findByText("Transcribing your recording…")).toBeVisible();
 const input=document.createElement("textarea");document.body.append(input);input.focus();
 await act(async()=>{client.setQueryData(recordingsKey(caseId),[recording]);});
 await waitFor(()=>expect(screen.getByRole("status")).toHaveTextContent("1 transcript is ready to review."));
 expect(input).toHaveFocus();
 const button=screen.getByRole("button",{name:"Review transcript"});
 await userEvent.click(button);
 expect(document.getElementById(button.getAttribute("aria-controls")!)).toContainElement(screen.getByRole("textbox",{name:"Review saved transcript"}));
 await userEvent.type(screen.getByRole("textbox",{name:"Review saved transcript"})," My correction.");
 await act(async()=>{client.setQueryData(recordingsKey(caseId),[{...recording}]);});
 expect(screen.getByRole("textbox",{name:"Review saved transcript"})).toHaveValue("First fictional event. My correction.");
 expect(screen.getByRole("button",{name:"Hide transcript"})).toHaveAttribute("aria-expanded","true");
 input.remove();
});
it("links a recovered recording to its testimony when no case is selected",async()=>{
 request.mockResolvedValue({items:[recording]});
 mount(null);
 expect(await screen.findByRole("link",{name:"Review transcript"})).toHaveAttribute("href",recording.href);
});
it("removes the ready prompt only after the recording is applied",async()=>{
 request.mockResolvedValue({items:[recording]});
 const {client}=mount();await screen.findByRole("heading",{name:"Your transcript is ready"});
 await act(async()=>{client.setQueryData(recordingsKey(caseId),[{...recording,status:"applied"}]);});
 await waitFor(()=>expect(screen.queryByText("Your transcript is ready")).not.toBeInTheDocument());
 expect(screen.getByRole("status")).toBeEmptyDOMElement();
});
it("keeps the ready transcript and unsaved corrections when a background refresh fails",async()=>{
 request.mockResolvedValue({items:[recording]});
 const {client}=mount();
 await userEvent.click(await screen.findByRole("button",{name:"Review transcript"}));
 await userEvent.type(screen.getByRole("textbox",{name:"Review saved transcript"})," My correction.");
 request.mockRejectedValue(new Error("Unable to connect to the service."));
 await act(async()=>{await client.invalidateQueries({queryKey:recordingsKey(caseId)});});
 expect(await screen.findByText("Saved recording updates could not load.")).toBeInTheDocument();
 expect(screen.getByRole("textbox",{name:"Review saved transcript"})).toHaveValue("First fictional event. My correction.");
 expect(screen.getByRole("button",{name:"Hide transcript"})).toHaveAttribute("aria-expanded","true");
});
