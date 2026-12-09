// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EvidenceStep } from "@/components/survivor/report/evidence-step";
import { WizardDraftProvider } from "./wizard-draft";
import { fictionalReport } from "@/test/fixtures/report";
const mocks = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), upload: vi.fn(), submit: vi.fn(), remove: vi.fn(), context: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push, replace: mocks.replace, refresh: mocks.refresh }) }));
vi.mock("@/features/evidence/api", () => ({ postEvidence: mocks.upload, removeEvidence: mocks.remove, saveEvidenceContext: mocks.context }));
vi.mock("@/features/cases/api", () => ({ postCaseSubmission: mocks.submit }));
afterEach(cleanup);
beforeEach(() => { Object.values(mocks).forEach(mock => mock.mockReset()); });
async function link(value: string) {
  await userEvent.type(screen.getByRole("textbox", { name: "Evidence URL or social media link" }), value);
  await userEvent.click(screen.getByRole("button", { name: "Add link" }));
}
describe("saved evidence and final submission", () => {
  it("saves an image, added link and context before Back and restores them when returning", async () => {
    mocks.upload.mockImplementation(async (_id,payload)=>({id:payload.client_id,context:null,link:payload.link,media:payload.file?{original_filename:payload.file.name,size_bytes:payload.file.size}:null}));
    mocks.context.mockImplementation(async (_case,id,context)=>({id,context}));
    const view=render(<WizardDraftProvider><EvidenceStep report={fictionalReport}/></WizardDraftProvider>);
    const file=new File(["fictional image bytes"],"saved-example.png",{type:"image/png"});
    await userEvent.upload(screen.getByLabelText("Choose evidence files"),file);
    await link("https://example.com/remembered");
    await userEvent.type(screen.getAllByLabelText(/Add context/)[0],"Fictional capture context");
    await userEvent.click(screen.getByRole("button",{name:"Back"}));
    await waitFor(()=>expect(mocks.push).toHaveBeenCalledWith(`/survivor/reports/new/timeline?caseId=${fictionalReport.id}`));
    expect(mocks.upload).toHaveBeenCalledTimes(2);
    expect(mocks.upload.mock.calls[0][1].file).toBe(file);
    expect(mocks.context).toHaveBeenCalledWith(fictionalReport.id,expect.any(String),"Fictional capture context","");
    view.rerender(<WizardDraftProvider><p>Timeline step</p></WizardDraftProvider>);
    view.rerender(<WizardDraftProvider><EvidenceStep report={fictionalReport}/></WizardDraftProvider>);
    expect(screen.getByText("saved-example.png")).toBeInTheDocument();
    expect(screen.getByText("https://example.com/remembered")).toBeInTheDocument();
    expect(screen.getAllByLabelText(/Add context/)[0]).toHaveValue("Fictional capture context");
    expect(mocks.submit).not.toHaveBeenCalled();
  });
  it("autosaves without navigation and preserves context typed during a slow upload", async () => {
    let complete!: (value:unknown)=>void;
    mocks.upload.mockImplementation((_id,payload)=>new Promise(resolve=>{complete=()=>resolve({id:payload.client_id,context:null});}));
    mocks.context.mockImplementation(async (_case,id,context)=>({id,context}));
    render(<EvidenceStep report={fictionalReport}/>);
    await userEvent.upload(screen.getByLabelText("Choose evidence files"),new File(["test"],"slow.png",{type:"image/png"}));
    await waitFor(()=>expect(mocks.upload).toHaveBeenCalledOnce(),{timeout:2500});
    const leaving=new Event("beforeunload",{cancelable:true}); window.dispatchEvent(leaving);
    expect(leaving.defaultPrevented).toBe(true);
    await userEvent.type(screen.getByLabelText(/Add context/),"Typed while saving");
    await act(async()=>complete({}));
    await waitFor(()=>expect(mocks.context).toHaveBeenCalledWith(fictionalReport.id,expect.any(String),"Typed while saving",""));
    expect(mocks.upload).toHaveBeenCalledOnce();
    expect(mocks.push).not.toHaveBeenCalled(); expect(mocks.submit).not.toHaveBeenCalled();
  });
  it("saves edits to context on existing evidence and blocks Back if the save fails", async () => {
    const record={id:"11111111-1111-4111-8111-111111111111",case_id:fictionalReport.id,variant:"link" as const,status:"under_review" as const,link:"https://example.com/saved",context:"Earlier context",date_added:"2026-11-30T10:00:00Z"};
    mocks.context.mockRejectedValueOnce(new Error("Offline")).mockImplementation(async (_case,id,context)=>({...record,id,context}));
    render(<EvidenceStep report={{...fictionalReport,evidences:[record]}}/>);
    await userEvent.clear(screen.getByLabelText(/Add context/));
    await userEvent.type(screen.getByLabelText(/Add context/),"Updated context");
    await userEvent.click(screen.getByRole("button",{name:"Back"}));
    expect(await screen.findByRole("alert")).toHaveTextContent("still here");
    expect(mocks.push).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/Add context/)).toHaveValue("Updated context");
    await userEvent.click(screen.getByRole("button",{name:"Back"}));
    await waitFor(()=>expect(mocks.push).toHaveBeenCalled());
    expect(mocks.context).toHaveBeenLastCalledWith(fictionalReport.id,record.id,"Updated context","Earlier context");
    expect(mocks.upload).not.toHaveBeenCalled();
  });
  it("retains real file bytes and uploads before submitting", async () => {
    mocks.upload.mockImplementation(async (_id, payload) => ({ id: payload.client_id }));
    mocks.submit.mockResolvedValue({ status: "submitted" });
    render(<EvidenceStep report={fictionalReport} />);
    const file = new File(["fictional evidence"], "example.png", { type: "image/png" });
    await userEvent.upload(screen.getByLabelText("Choose evidence files"), file);
    await userEvent.click(screen.getByRole("button", { name: "Submit report" }));
    await screen.findByRole("dialog", { name: "Your report has been received" });
    expect(mocks.push).not.toHaveBeenCalled();
    expect(mocks.upload.mock.calls[0][1].file).toBe(file);
    expect(mocks.upload.mock.invocationCallOrder[0]).toBeLessThan(mocks.submit.mock.invocationCallOrder[0]);
    expect(mocks.submit).toHaveBeenCalledWith(fictionalReport.id);
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByText("You don’t have to remember everything today");
    await userEvent.click(screen.getByRole("button", { name: "Proceed to Dashboard" }));
    expect(mocks.replace).toHaveBeenCalledWith("/survivor/dashboard");
  });
  it("retries only unsaved items after a partial upload failure", async () => {
    mocks.upload.mockImplementationOnce(async (_id, payload) => ({ id: payload.client_id }))
      .mockRejectedValueOnce(new Error("timeout"))
      .mockImplementationOnce(async (_id, payload) => ({ id: payload.client_id }));
    mocks.submit.mockResolvedValue({ status: "submitted" });
    render(<EvidenceStep report={fictionalReport} />);
    await link("https://example.com/one"); await link("https://example.com/two");
    await userEvent.click(screen.getByRole("button", { name: "Submit report" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Saved items are kept");
    expect(mocks.submit).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Submit report" }));
    await waitFor(() => expect(mocks.submit).toHaveBeenCalledTimes(1));
    expect(mocks.upload).toHaveBeenCalledTimes(3);
    expect(mocks.upload.mock.calls[1][1].client_id).toBe(mocks.upload.mock.calls[2][1].client_id);
  });
  it("saves a draft without submitting", async () => {
    render(<EvidenceStep report={fictionalReport} />);
    await userEvent.click(screen.getByRole("button", { name: "Save draft and exit" }));
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith(`/survivor/cases/${fictionalReport.id}`));
    expect(mocks.submit).not.toHaveBeenCalled();
  });
  it("does not announce success when final submission fails", async () => {
    mocks.submit.mockRejectedValueOnce(new Error("Submission unavailable"));
    render(<EvidenceStep report={fictionalReport} />);
    await userEvent.click(screen.getByRole("button", { name: "Submit report" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Saved items are kept");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mocks.replace).not.toHaveBeenCalled();
  });
  it("adds evidence to a submitted report without submitting it again or leaving the case", async () => {
    const saved = vi.fn();
    mocks.upload.mockImplementation(async (_id, payload) => ({ id: payload.client_id, link: payload.link }));
    render(<EvidenceStep report={{ ...fictionalReport, status: "submitted" }} onSaved={saved} />);
    expect(screen.queryByRole("button", { name: "Submit report" })).not.toBeInTheDocument();
    await link("https://example.com/later");
    await userEvent.click(screen.getByRole("button", { name: "Save evidence" }));
    await waitFor(() => expect(saved).toHaveBeenCalledWith([expect.objectContaining({ link: "https://example.com/later" })]));
    expect(mocks.submit).not.toHaveBeenCalled();
    expect(mocks.push).not.toHaveBeenCalled();
    expect(mocks.refresh).toHaveBeenCalled();
  });
  it("keeps confirmed supplementary uploads when retrying a partial failure", async () => {
    const saved = vi.fn();
    mocks.upload.mockImplementationOnce(async (_id, payload) => ({ id: payload.client_id, link: payload.link }))
      .mockRejectedValueOnce(new Error("timeout"))
      .mockImplementationOnce(async (_id, payload) => ({ id: payload.client_id, link: payload.link }));
    render(<EvidenceStep report={{ ...fictionalReport, status: "submitted" }} onSaved={saved} />);
    await link("https://example.com/first"); await link("https://example.com/second");
    await userEvent.click(screen.getByRole("button", { name: "Save evidence" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Saved items are kept");
    expect(saved).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Save evidence" }));
    await waitFor(() => expect(saved).toHaveBeenCalledWith([
      expect.objectContaining({ link: "https://example.com/first" }),
      expect.objectContaining({ link: "https://example.com/second" }),
    ]));
    expect(mocks.upload).toHaveBeenCalledTimes(3);
    expect(mocks.submit).not.toHaveBeenCalled();
  });
});
