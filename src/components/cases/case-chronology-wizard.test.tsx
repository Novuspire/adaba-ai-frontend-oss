// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CaseChronology } from "./case-chronology";
const mocks = vi.hoisted(() => ({ request: vi.fn(), next: vi.fn(), exit: vi.fn() }));
vi.mock("@/lib/api/browser", () => ({ browserApiRequest: mocks.request }));
const initial = { version: 0, assessment_id: null, status: "not_ready", events: [], can_edit: true, newer_ai_draft: false, ordering_confidence: "uncertain", ordering_reason: "" };
function mount() { render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><CaseChronology caseId="fictional-case" wizard onContinue={mocks.next} onExit={mocks.exit} /></QueryClientProvider>); }
afterEach(cleanup);
beforeEach(() => { vi.clearAllMocks(); mocks.request.mockResolvedValue(initial); });
it("autosaves edits privately and uses the new version when the survivor confirms", async () => {
  let data={...initial,version:4,events:[{id:"fictional-event",text:"A fictional event.",reported_time:null}]};
  mocks.request.mockImplementation(async (_path,options)=>{
    if(options?.method === "PUT") {const payload=JSON.parse(options.body); data={...data,version:data.version+1,status:payload.status,events:payload.events};}
    return data;
  });
  mount();
  await userEvent.type(await screen.findByLabelText("What happened, event 1")," A remembered detail.");
  await waitFor(()=>expect(mocks.request.mock.calls.some(([,options])=>options?.method === "PUT")).toBe(true),{timeout:2500});
  const first=JSON.parse(mocks.request.mock.calls.find(([,options])=>options?.method === "PUT")![1].body);
  expect(first).toMatchObject({status:"private_draft",expected_version:4});
  expect(mocks.next).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole("button",{name:"Continue to evidence"}));
  await waitFor(()=>expect(mocks.next).toHaveBeenCalledOnce());
  const last=JSON.parse(mocks.request.mock.calls.filter(([,options])=>options?.method === "PUT").at(-1)![1].body);
  expect(last).toMatchObject({status:"survivor_confirmed",expected_version:5});
});
it("lets a survivor skip an empty timeline", async () => {
  mount();
  await userEvent.click(await screen.findByRole("button", { name: "Do this later" }));
  expect(mocks.next).toHaveBeenCalledOnce();
  const put = mocks.request.mock.calls.find(([, options]) => options?.method === "PUT");
  expect(JSON.parse(put![1].body)).toMatchObject({ editor_state: { deferred: true }, status: "private_draft", events: [] });
});
it("preserves uncertain order and approximate dates when confirming events", async () => {
  mount();
  await userEvent.click(await screen.findByRole("button", { name: "Write a moment myself" }));
  await userEvent.type(screen.getByLabelText("What happened, event 1"), "Fictional messages began.");
  await userEvent.type(screen.getByLabelText("When, event 1 (optional)"), "Early January");
  mocks.request.mockResolvedValueOnce({ ...initial, version: 1, status: "survivor_confirmed", events: [{ id: "saved", text: "Fictional messages began.", reported_time: "Early January", order_uncertain: true }] });
  await userEvent.click(screen.getByRole("button", { name: "Continue to evidence" }));
  await waitFor(() => expect(mocks.next).toHaveBeenCalledOnce());
  const payload = JSON.parse(mocks.request.mock.calls.filter(([, options]) => options?.method === "PUT").at(-1)![1].body);
  expect(payload.status).toBe("survivor_confirmed");
  expect(payload.events[0]).toMatchObject({ text: "Fictional messages began.", reported_time: "Early January", order_uncertain: false });
});
it("saves work privately before deferring and prevents navigation on a failed save", async () => {
  mount();
  await userEvent.click(await screen.findByRole("button", { name: "Write a moment myself" }));
  await userEvent.type(screen.getByLabelText("What happened, event 1"), "A fictional remembered event.");
  mocks.request.mockRejectedValueOnce(new Error("Could not save. Retry."));
  await userEvent.click(screen.getByRole("button", { name: "Do this later" }));
  expect(await screen.findByText("Could not save. Retry.")).toBeInTheDocument();
  expect(mocks.next).not.toHaveBeenCalled();
  expect(screen.getByLabelText("What happened, event 1")).toHaveValue("A fictional remembered event.");
  expect(JSON.parse(mocks.request.mock.calls.find(([, options]) => options?.method === "PUT")![1].body).status).toBe("private_draft");
});
it("lets survivors continue with no timeline and with an unfinished empty row", async () => {
  mount();
  await userEvent.click(await screen.findByRole("button", { name: "Continue to evidence" }));
  expect(mocks.next).toHaveBeenCalledOnce();
  mocks.next.mockClear();
  await userEvent.click(screen.getByRole("button", { name: "Write a moment myself" }));
  mocks.request.mockResolvedValueOnce({ ...initial, version: 1, status: "private_draft" });
  await userEvent.click(screen.getByRole("button", { name: "Continue to evidence" }));
  await waitFor(() => expect(mocks.next).toHaveBeenCalledOnce());
  const put = mocks.request.mock.calls.find(([, options]) => options?.method === "PUT");
  expect(JSON.parse(put![1].body)).toMatchObject({ status: "private_draft", events: [] });
});
