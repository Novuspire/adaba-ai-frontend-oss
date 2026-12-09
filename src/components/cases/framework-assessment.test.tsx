// @vitest-environment jsdom
import { QueryClient,QueryClientProvider } from "@tanstack/react-query";
import { cleanup,render,screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach,expect,it,vi } from "vitest";
import { FrameworkAssessment } from "./framework-assessment";
import fixture from "@/features/framework-assessment/fixture.test.json";
const request=vi.hoisted(()=>vi.fn());
vi.mock("@/lib/api/browser",()=>({browserApiRequest:request}));
afterEach(()=>{cleanup();request.mockReset();});
function mount(){render(<QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}><FrameworkAssessment caseId="a0000000-0000-4000-8000-000000000001"/></QueryClientProvider>);}
it("starts unassessed and records unknowns explicitly while an urgent concern remains independent",async()=>{
 request.mockImplementation(async(_path:string,options?:RequestInit)=>options?.method==="POST"?fixture.saved:fixture.initial);mount();const user=userEvent.setup();
 await user.click(await screen.findByRole("button",{name:"Review assessment"}));
 await user.click(screen.getByText("Evidence completeness categories",{exact:true}));
 await user.selectOptions(screen.getByRole("combobox",{name:"Survivor narrative · 20%"}),"0");
 const narrativeId=screen.getByRole("combobox",{name:"Survivor narrative · 20%"}).id;await user.type(document.getElementById(`${narrativeId}-reason`)!,"No current narrative supplied.");
 await user.selectOptions(screen.getByRole("combobox",{name:"Immediate or imminent physical danger"}),"true");
 await user.type(screen.getByRole("textbox",{name:"Reviewer rationale and safe next steps"}),"Fictional urgent review; establish safe contact.");
 await user.click(screen.getByRole("button",{name:"Save assessment"}));
 expect(await screen.findByText("High · urgent override")).toBeInTheDocument();
 expect(screen.getByText(/100 · incomplete/)).toBeInTheDocument();
 const saved=request.mock.calls.find(([,options])=>options?.method==="POST");
 expect(JSON.parse(saved![1].body)).toMatchObject({expected_version:0,expected_snapshot:"a".repeat(64),risk:{physical:{rating:null}},urgent_flags:{immediate_danger:true,death_or_weapon_threat:null}});
});
it("preserves reviewer work when a stale save is rejected",async()=>{
 request.mockImplementation(async(_path:string,options?:RequestInit)=>{if(options?.method==="POST")throw new Error("The case or assessment changed. Reload before saving.");return fixture.initial;});mount();const user=userEvent.setup();
 await user.click(await screen.findByRole("button",{name:"Review assessment"}));
 await user.type(screen.getByRole("textbox",{name:"Reviewer rationale and safe next steps"}),"Keep this fictional review draft.");
 await user.click(screen.getByRole("button",{name:"Save assessment"}));
 expect(await screen.findByRole("alert")).toHaveTextContent("case or assessment changed");
 expect(screen.getByRole("textbox",{name:"Reviewer rationale and safe next steps"})).toHaveValue("Keep this fictional review draft.");
});
it("labels outdated findings and keeps closed cases read-only",async()=>{
 request.mockResolvedValue({...fixture.saved,can_edit:false,review:{...fixture.saved.review,stale:true}});mount();
 expect(await screen.findByRole("alert")).toHaveTextContent("Case information changed");
 expect(screen.queryByRole("button",{name:"Review assessment"})).not.toBeInTheDocument();
});
