// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { LiveCaseTestimonyTab } from "./live-case-testimony-tab";
import { caseSchema } from "@/features/cases/schemas";
import { browserApiRequest } from "@/lib/api/browser";
vi.mock("@/lib/api/browser", () => ({ browserApiRequest: vi.fn() }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });
it("saves a private transcript draft then confirms it without losing the earlier words", async () => {
 const report=caseSchema.parse({id:"b0bd809d-4b24-4eba-a26c-4156fd364796",case_no:"SAMPLE",status:"submitted",last_updated:"2026-11-02T10:00:00Z",date_added:"2026-11-02T10:00:00Z",lawyer_sharing_allowed:true});
 let state={version:0,can_edit:true,current_text:"The first message arrived last month.",pending_text:null as string|null,confirmed:true,history:[] as {version:number;text:string;kind:string;confirmed:boolean;saved_at:string}[]};
 vi.mocked(browserApiRequest).mockImplementation(async (_path, options) => {
  if(options?.method==="PUT") {
   const update=JSON.parse(options.body as string);
   expect(update.expected_version).toBe(state.version);
   state={...state,version:state.version+1,current_text:update.confirm?update.text:state.current_text,pending_text:update.confirm?null:update.text,confirmed:update.confirm,history:[{version:state.version+1,text:update.text,kind:update.kind,confirmed:update.confirm,saved_at:"2026-11-02T10:10:00Z"},...state.history]};
  }
  return state;
 });
 const user=userEvent.setup();
 render(<QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}><LiveCaseTestimonyTab report={report} onMessages={()=>{}}/></QueryClientProvider>);
 const transcript=await screen.findByRole("textbox",{name:"Your testimony transcript"});
 await waitFor(()=>expect(transcript).toHaveValue(state.current_text));
 await user.clear(transcript); await user.type(transcript,"The first message arrived last month. Another arrived yesterday.");
 await user.click(screen.getByRole("button",{name:"Save draft"}));
 expect(await screen.findByText("Private draft saved.")).toBeVisible();
 expect(state.current_text).toBe("The first message arrived last month.");
 expect(state.pending_text).toContain("yesterday");
 await user.click(screen.getByRole("button",{name:"Save & share with lawyer"}));
 expect(await screen.findByText("Your update is confirmed. Earlier versions are preserved.")).toBeVisible();
 expect(state.pending_text).toBeNull(); expect(state.current_text).toContain("yesterday"); expect(state.history).toHaveLength(2);
 expect(screen.getByText("Shared with lawyer")).toBeVisible();
});
