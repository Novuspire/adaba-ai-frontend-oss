// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LawyerCaseEvidence } from "./lawyer-case-evidence";
import { LawyerCaseTestimony } from "./lawyer-case-testimony";
import { sendCaseMessage } from "@/features/case-messaging/api";
import { browserApiRequest } from "@/lib/api/browser";
vi.mock("@/components/cases/case-story-editor", () => ({ CaseStoryEditor: () => <div>Story history</div> }));
vi.mock("@/features/case-messaging/api",()=>({sendCaseMessage:vi.fn()}));
vi.mock("@/lib/api/browser",()=>({browserApiRequest:vi.fn()}));
vi.mock("next/navigation",()=>({useRouter:()=>({refresh:vi.fn()}),usePathname:()=>"/legal/cases"}));
afterEach(cleanup);
const id="9cddda58-a557-450f-b841-673b8b91f60a";
const evidence={case_no:"SAMPLE-1",can_review:true,items:[{id,variant:"image",status:"under_review",date_added:"2026-10-26T10:00:00Z",context:"SAMPLE",link:null,media:{id,original_filename:"SAMPLE.png",mime_type:"image/png"},context_request:null}]};
function mount(child:React.ReactNode){render(<QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}>{child}</QueryClientProvider>);}
it("preserves the lawyer evidence table and sends an actionable context request",async()=>{
 vi.mocked(browserApiRequest).mockReset().mockResolvedValueOnce(evidence).mockResolvedValueOnce({...evidence,items:[{...evidence.items[0],status:"needs_context",context_request:{message:"Which date?",at:"2026-10-26T10:01:00Z"}}]});
 const user=userEvent.setup();mount(<LawyerCaseEvidence caseId={id}/>);
 await screen.findByRole("heading",{name:"Evidence"});expect(screen.getByRole("combobox",{name:"Sort evidence"})).toBeVisible();
 expect(screen.getByRole("button",{name:"Mark evidence verified"})).toBeDisabled();
 expect(screen.getByRole("tab",{name:"Screenshots"})).toBeVisible();expect(screen.getByRole("columnheader",{name:"Added"})).toBeVisible();
 await user.click(screen.getByRole("button",{name:"More actions for SAMPLE.png"}));await user.click(screen.getByRole("button",{name:"Request more context"}));
 await user.type(screen.getByRole("textbox",{name:"What needs clarification?"}),"Which date?");await user.click(screen.getByRole("button",{name:"Send context request"}));
 await screen.findByText("Context request sent to the survivor.");expect(JSON.parse(vi.mocked(browserApiRequest).mock.calls[1][1]?.body as string)).toMatchObject({expected_status:"under_review",status:"needs_context",context_request:"Which date?"});
});
it("completes evidence verification only after all items are accepted",async()=>{
 const accepted={...evidence,case_status:"lawyer_assigned",items:[{...evidence.items[0],status:"accepted"}]};
 vi.mocked(browserApiRequest).mockReset().mockResolvedValueOnce(accepted).mockResolvedValueOnce({...accepted,case_status:"evidence_verified"});
 mount(<LawyerCaseEvidence caseId={id}/>);
 await userEvent.click(await screen.findByRole("button",{name:"Mark evidence verified"}));
 expect(await screen.findByRole("button",{name:"Evidence verified"})).toBeDisabled();
 expect(JSON.parse(vi.mocked(browserApiRequest).mock.calls[1][1]?.body as string)).toEqual({evidence_ids:[id]});
});
it("shows the designed testimony panels with truthful missing-audio state and saves private notes",async()=>{
 const data={version:0,private_notes:"",reviewed_at:null,saved_at:null,assignment_token:"token",can_send:true,testimonies:[{id,text:"SAMPLE original testimony",submitted_at:"2026-10-26T10:00:00Z",media:null}],clarifications:[]};
 vi.mocked(browserApiRequest).mockReset().mockResolvedValueOnce(data).mockResolvedValueOnce({...data,version:1,private_notes:"PRIVATE SAMPLE"});
 const user=userEvent.setup();const next=vi.fn();mount(<LawyerCaseTestimony caseId={id} onEvidence={next}/>);
 await screen.findByText("SAMPLE original testimony");expect(screen.getByRole("heading",{name:"Review status"})).toBeVisible();expect(screen.getByRole("button",{name:"Download audio"})).toBeDisabled();
 await user.type(screen.getByRole("textbox",{name:"Private testimony notes"}),"PRIVATE SAMPLE");await user.click(screen.getByRole("button",{name:"Save notes"}));await screen.findByText("Private notes saved.");
 expect(JSON.parse(vi.mocked(browserApiRequest).mock.calls[1][1]?.body as string)).toMatchObject({expected_version:0,private_notes:"PRIVATE SAMPLE",reviewed:false});
 await user.click(screen.getByRole("button",{name:"Continue to evidence"}));expect(next).toHaveBeenCalledOnce();
});

it("submits a testimony clarification to case messages",async()=>{
 const data={version:0,private_notes:"",reviewed_at:null,saved_at:null,assignment_token:"token",can_send:true,testimonies:[{id,text:"SAMPLE testimony",submitted_at:"2026-10-26T10:00:00Z",media:null}],clarifications:[]};
 vi.mocked(browserApiRequest).mockReset().mockResolvedValue(data);
 vi.mocked(sendCaseMessage).mockResolvedValue({} as Awaited<ReturnType<typeof sendCaseMessage>>);
 const user=userEvent.setup();mount(<LawyerCaseTestimony caseId={id} onEvidence={()=>{}}/>);
 await user.click(await screen.findByRole("button",{name:"Request clarification"}));
 await user.type(screen.getByRole("textbox",{name:"What would you like to clarify?"}),"Which date did this happen?");
 await user.click(screen.getByRole("button",{name:"Send clarification request"}));
 expect(await screen.findByText("Clarification request sent to the survivor.")).toBeVisible();
 expect(sendCaseMessage).toHaveBeenCalledWith(id,expect.objectContaining({content:"Testimony clarification requested\n\nWhich date did this happen?",assignment_token:"token"}));
});
