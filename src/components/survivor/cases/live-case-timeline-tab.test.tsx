// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { LiveCaseTimelineTab } from "./live-case-timeline-tab";
import { caseSchema } from "@/features/cases/schemas";
const request=vi.hoisted(()=>vi.fn());
vi.mock("@/lib/api/browser",()=>({browserApiRequest:request}));
vi.mock("@/features/case-messaging/api",()=>({fetchCaseThread:vi.fn(async()=>({messages:[]})),sendCaseMessage:vi.fn()}));
const id="a2000000-0000-4000-8000-000000000026";
const evidenceId="b2000000-0000-4000-8000-000000000026";
const report=caseSchema.parse({id,case_no:"TEST-TIMELINE",status:"draft",last_updated:"2026-11-20T12:00:00Z",date_added:"2026-11-20T12:00:00Z",testimonies:[],evidences:[{id:evidenceId,case_id:id,variant:"link",status:"under_review",link:"https://example.com/fictional-evidence",date_added:"2026-11-20T12:00:00Z"}]});
const timeline={version:2,story_version:3,assessment_id:null,status:"private_draft",can_edit:true,newer_ai_draft:false,ordering_confidence:"uncertain",ordering_reason:"Check the order.",events:[{id:"first",title:"First event",text:"A fictional message arrived.",reported_time:"yesterday",evidence_ids:[]}]};
function mount(){const client=new QueryClient({defaultOptions:{queries:{retry:false}}});render(<QueryClientProvider client={client}><LiveCaseTimelineTab report={report} onMessages={()=>{}} /></QueryClientProvider>);return client;}
afterEach(()=>{cleanup();request.mockReset();});
function setResponse(){request.mockImplementation(async(_path:string,options?:RequestInit)=>options?.method==="PUT"?{...timeline,...JSON.parse(options.body as string),version:3}:timeline);}
it("uses the version captured before editing even if a newer timeline enters the cache",async()=>{
 setResponse();const client=mount();const user=userEvent.setup();
 await user.click(await screen.findByRole("button",{name:"Correct event"}));
 const dialog=screen.getByRole("dialog",{name:"Correct timeline event"});
 await user.type(within(dialog).getByRole("textbox",{name:/Description/})," My correction.");
 await act(async()=>{client.setQueryData(["case-timeline",id],{...timeline,version:5,story_version:6});});
 await waitFor(()=>expect(client.getQueryData(["case-timeline",id])).toMatchObject({version:5}));
 await user.click(within(dialog).getByRole("button",{name:"Save correction"}));
 await user.click(screen.getByRole("button",{name:"Confirm timeline"}));
 await screen.findByText("Timeline confirmed and saved.");
 const saved=request.mock.calls.find(([,options])=>options?.method==="PUT");
 expect(JSON.parse(saved![1].body)).toMatchObject({expected_version:2,expected_story_version:3,events:[{text:"A fictional message arrived. My correction."}]});
});
it("keeps an existing evidence association when a newly added incident is corrected and saved",async()=>{
 setResponse();mount();const user=userEvent.setup();
 await user.click(await screen.findByRole("button",{name:"Add missing incident"}));
 const panel=screen.getByLabelText("Add missing incident",{selector:"div"});
 await user.type(within(panel).getByRole("textbox",{name:"Approximate date"}),"last month");
 await user.type(within(panel).getByRole("textbox",{name:/Short event title/}),"Another event");
 await user.type(within(panel).getByRole("textbox",{name:/What happened/}),"A fictional follow-up.");
 await user.selectOptions(within(panel).getByRole("combobox",{name:/Link to existing evidence/}),evidenceId);
 await user.click(within(panel).getByRole("button",{name:"Add to timeline"}));
 const card=screen.getByRole("heading",{name:"Another event"}).closest("li")!;
 await user.click(within(card).getByRole("button",{name:"Correct event"}));
 await user.click(within(screen.getByRole("dialog")).getByRole("button",{name:"Save correction"}));
 await user.click(screen.getByRole("button",{name:"Confirm timeline"}));
 await screen.findByText("Timeline confirmed and saved.");
 const saved=request.mock.calls.find(([,options])=>options?.method==="PUT");
 expect(JSON.parse(saved![1].body).events[1].evidence_ids).toEqual([evidenceId]);
});
