// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { SafetyPreferencesPage } from "./safety-preferences-page";
import { emptyIntake } from "@/features/intake/schema";
const request=vi.hoisted(()=>vi.fn());
vi.mock("@/lib/api/browser",()=>({browserApiRequest:request}));
afterEach(()=>{cleanup();vi.restoreAllMocks();request.mockReset();});
const cases=[{id:"a0000000-0000-4000-8000-000000000001",case_no:"TEST-1",status:"submitted"},{id:"a0000000-0000-4000-8000-000000000002",case_no:"TEST-2",status:"draft"}];
it("opens the requested case and protects unfinished answers when switching reports",async()=>{
 request.mockResolvedValue({intake:emptyIntake(),version:0,can_edit:true,safety_review_requested:false});
 const confirm=vi.spyOn(window,"confirm").mockReturnValue(false);
 render(<QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}><SafetyPreferencesPage cases={cases} initialCaseId={cases[1].id}/></QueryClientProvider>);
 const user=userEvent.setup();expect(screen.getByRole("combobox",{name:"Your report"})).toHaveValue(cases[1].id);
 await user.click(await screen.findByRole("button",{name:"Edit preferences"}));
 await user.selectOptions(screen.getByRole("combobox",{name:"Is it safe for staff to contact you outside the app?"}),"no");
 await user.selectOptions(screen.getByRole("combobox",{name:"Your report"}),cases[0].id);
 expect(confirm).toHaveBeenCalled();expect(screen.getByRole("combobox",{name:"Your report"})).toHaveValue(cases[1].id);
 await user.click(screen.getByRole("button",{name:"Save preferences"}));
 await waitFor(()=>expect(request.mock.calls.some(([,options])=>options?.method==="PUT")).toBe(true));
 const save=request.mock.calls.find(([,options])=>options?.method==="PUT");
 expect(save?.[0]).toBe(`/api/cases/${cases[1].id}/survivor-intake`);
 expect(JSON.parse(save?.[1].body)).toMatchObject({expected_version:0,intake:{safe_to_contact:"no"}});
});
