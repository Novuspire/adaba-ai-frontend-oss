// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { CaseWorkflowControls } from "./case-workflow-controls";
import { browserApiRequest } from "@/lib/api/browser";
import { legalOverviewFixture } from "@/test/fixtures/legal-overview";
vi.mock("@/lib/api/browser", () => ({ browserApiRequest: vi.fn() }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });
it("shows the survivor-controlled alias without submitting a stale copy during staff review", async () => {
  vi.mocked(browserApiRequest).mockResolvedValue({});
  const record = {...legalOverviewFixture.attention[0], alias:"Bluebird"}, onSaved=vi.fn(), user=userEvent.setup();
  render(<CaseWorkflowControls record={record} options={{lawyers:[],jurisdictions:[],library_id:"private",library_version:"v1",fictional_pilot:true}} onSaved={onSaved} />);
  await user.click(screen.getByText("Review case details"));
  expect(screen.getByRole("textbox",{name:"Survivor alias"})).toHaveValue("Bluebird");
  expect(screen.getByRole("textbox",{name:"Survivor alias"})).toHaveAttribute("readonly");
  await user.type(screen.getByRole("textbox",{name:"Reviewed issue type"}),"Reviewed category");
  await user.click(screen.getByRole("button",{name:"Save case details"}));
  await waitFor(()=>expect(onSaved).toHaveBeenCalledOnce());
  const options=vi.mocked(browserApiRequest).mock.calls[0][1];
  expect(JSON.parse(options?.body as string)).toEqual({expected_updated_at:record.updated_at,issue_type:"Reviewed category",priority:null});
});
