// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { emptyIntake } from "@/features/intake/schema";
import { SurvivorIntakePanel } from "./survivor-intake";
const request = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/browser", () => ({ browserApiRequest: request }));
afterEach(() => { cleanup(); request.mockReset(); });
const caseId = "a0000000-0000-4000-8000-000000000001";
function mount(owner = true) {
  render(<QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}><SurvivorIntakePanel caseId={caseId} owner={owner}/></QueryClientProvider>);
}
it("lets the survivor save restricted contact and an urgent concern without completing other questions", async () => {
 let state = { intake: emptyIntake(), version: 0, can_edit: true, safety_review_requested: false };
 request.mockImplementation(async (_url, options) => {
  if (options?.method === "PUT") { const payload = JSON.parse(options.body); expect(payload.expected_version).toBe(0); state = { ...state, version: 1, intake: payload.intake, safety_review_requested: true }; }
  return state;
 });
 mount();const user=userEvent.setup();await user.click(await screen.findByRole("button",{name:"Edit preferences"}));
 await user.selectOptions(screen.getByRole("combobox",{name:"Is there immediate danger or an urgent safety concern?"}),"yes");
 await user.selectOptions(screen.getByRole("combobox",{name:"Is it safe for staff to contact you outside the app?"}),"no");
 await user.click(screen.getByRole("button",{name:"Save preferences"}));
 expect(await screen.findByText("Your preferences are saved.")).toBeVisible();
 expect(screen.getByText("Do not contact outside the app")).toBeVisible();
 expect(screen.getByText(/You reported an urgent safety concern/)).toBeVisible();
 expect(state.intake.support_requested).toBe("not_asked");
});
it("retains an edited answer when a stale save is rejected",async()=>{
 request.mockImplementation(async(_url,options)=>{if(options?.method==="PUT")throw new Error("Your preferences changed in another window. Reload before saving.");return {intake:emptyIntake(),version:3,can_edit:true,safety_review_requested:false};});
 mount();const user=userEvent.setup();await user.click(await screen.findByRole("button",{name:"Edit preferences"}));
 await user.type(screen.getByRole("textbox",{name:"Anything staff should know about your safety? (optional)"}),"Keep these fictional details.");
 await user.click(screen.getByRole("button",{name:"Save preferences"}));
 expect(await screen.findByRole("alert")).toHaveTextContent("another window");
 expect(screen.getByRole("textbox",{name:"Anything staff should know about your safety? (optional)"})).toHaveValue("Keep these fictional details.");
});
it("shows contact instructions to reviewers without edit controls",async()=>{
 request.mockResolvedValue({intake:{...emptyIntake(),safe_to_contact:"yes",contact_channel:"email",contact_window:"Weekday mornings"},version:1,can_edit:false,safety_review_requested:false});
 mount(false);expect(await screen.findByText("Email by staff arrangement; automatic emails paused")).toBeVisible();
 expect(screen.getByText("Weekday mornings")).toBeVisible();expect(screen.queryByRole("button",{name:"Edit preferences"})).not.toBeInTheDocument();
});
