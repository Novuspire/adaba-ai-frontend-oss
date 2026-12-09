// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { CaseChronology } from "./case-chronology";
vi.mock("@/lib/api/browser",()=>({browserApiRequest:vi.fn(async()=>({version:3,assessment_id:null,status:"survivor_confirmed",can_edit:false,newer_ai_draft:false,ordering_confidence:"human_reviewed",ordering_reason:"Confirmed as remembered.",events:[{id:"one",title:"Saved event title",text:"A fictional message arrived.",reported_time:"last month",time:"09:30",location:"WhatsApp",evidence_ids:["a0000000-0000-4000-8000-000000000001"]}]}))}));
afterEach(cleanup);
it("shows the saved title, time, platform and evidence association to a read-only reviewer",async()=>{
 render(<QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}><CaseChronology caseId="fictional-case" readOnly /></QueryClientProvider>);
 expect(await screen.findByRole("heading",{name:"Saved event title"})).toBeInTheDocument();
 expect(screen.getByText(/09:30/)).toBeInTheDocument();
 expect(screen.getByText(/WhatsApp/)).toBeInTheDocument();
 expect(screen.getByText("1 linked evidence item")).toBeInTheDocument();
 expect(screen.queryByRole("button",{name:"Correct event"})).not.toBeInTheDocument();
});
