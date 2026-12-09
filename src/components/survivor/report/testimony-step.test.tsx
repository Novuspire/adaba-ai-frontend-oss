// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TestimonyStep } from "@/components/survivor/report/testimony-step";
import { fictionalReport } from "@/test/fixtures/report";
import { emptyIntake } from "@/features/intake/schema";
const mocks = vi.hoisted(() => ({ push: vi.fn(), save: vi.fn() }));
vi.mock("@/lib/api/browser", () => ({ browserApiRequest: vi.fn().mockResolvedValue({}) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("@/features/reports/api", () => ({ saveReportDraft: mocks.save }));
vi.mock("@/components/survivor/transcription/recordings-panel", () => ({ RecordingsPanel: () => null }));
afterEach(cleanup);
beforeEach(() => { mocks.push.mockReset(); mocks.save.mockReset(); });

describe("saved testimony", () => {
  it("autosaves privately and confirms using the server's latest receipt version", async () => {
    mocks.save.mockResolvedValue({...fictionalReport,story_version:5,intake_version:2});
    render(<TestimonyStep initialCase={fictionalReport} initialStoryVersion={4} initialIntake={{intake:emptyIntake(),version:2,can_edit:true,safety_review_requested:false}}/>);
    await userEvent.type(screen.getByPlaceholderText("Describe what happened in your own words…")," Additional fictional detail.");
    await waitFor(()=>expect(mocks.save).toHaveBeenCalled(),{timeout:2500});
    expect(mocks.save.mock.calls[0][1]).toMatchObject({story_confirmed:false,expected_story_version:4,expected_intake_version:2});
    expect(mocks.push).not.toHaveBeenCalled();
    await userEvent.click(screen.getAllByRole("button",{name:/continue/i})[0]);
    await waitFor(()=>expect(mocks.push).toHaveBeenCalled());
    expect(mocks.save).toHaveBeenLastCalledWith(fictionalReport.id,expect.objectContaining({story_confirmed:true,expected_story_version:5,expected_intake_version:2}));
  });
  it("can leave a reopened audio-only draft while transcription is pending", async () => {
    render(<TestimonyStep initialCase={{ ...fictionalReport, testimonies: [] }} />);
    await userEvent.click(screen.getByRole("button", { name: "Save draft and exit" }));
    expect(mocks.push).toHaveBeenCalledWith("/survivor/dashboard");
    expect(mocks.save).not.toHaveBeenCalled();
  });
  it("restores the draft and preserves an unknown date and sharing choice", async () => {
    mocks.save.mockResolvedValue(fictionalReport);
    render(<TestimonyStep initialCase={fictionalReport} />);
    expect(screen.queryByText(/A quick follow-up from Justice Intake/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(screen.getByPlaceholderText("Describe what happened in your own words…")).toHaveValue(fictionalReport.testimonies[0].text);
    expect(screen.getByRole("switch")).not.toBeChecked();
    await userEvent.click(screen.getAllByRole("button", { name: /continue/i })[0]);
    await waitFor(() => expect(mocks.save).toHaveBeenCalled());
    expect(mocks.save).toHaveBeenCalledWith(fictionalReport.id, {
      testimony: fictionalReport.testimonies[0].text, happened_at: null, platforms: ["WhatsApp"],
      involved_people: "Unknown person", is_recurring: "yes", share_with_lawyer: false, recording_ids: [], story_confirmed: true, expected_story_version: 0,
      intake_context: emptyIntake(), expected_intake_version: 0,
    });
    expect(mocks.push).toHaveBeenCalledWith(`/survivor/reports/new/timeline?caseId=${fictionalReport.id}`);
  });
  it("saves an unfinished account without confirming or advancing it", async () => {
    mocks.save.mockResolvedValue(fictionalReport);
    render(<TestimonyStep initialCase={fictionalReport} initialStoryVersion={4} />);
    await userEvent.click(screen.getByRole("button", { name: "Save draft and exit" }));
    await waitFor(() => expect(mocks.save).toHaveBeenCalled());
    expect(mocks.save.mock.calls[0][1]).toMatchObject({ story_confirmed: false, expected_story_version: 4 });
    expect(mocks.push).toHaveBeenCalledWith("/survivor/dashboard");
  });
  it("retains the story and uses the same retry identity after a failed save", async () => {
    mocks.save.mockRejectedValueOnce(new Error("timeout")).mockResolvedValue(fictionalReport);
    render(<TestimonyStep />);
    await userEvent.type(screen.getByPlaceholderText("Describe what happened in your own words…"), "My fictional story");
    await userEvent.click(screen.getAllByRole("button", { name: /continue/i })[0]);
    expect(await screen.findByRole("alert")).toHaveTextContent("We couldn’t save your story");
    expect(mocks.push).not.toHaveBeenCalled();
    await userEvent.click((await screen.findAllByRole("button", { name: /continue/i }))[0]);
    await waitFor(() => expect(mocks.push).toHaveBeenCalled());
    expect(mocks.save.mock.calls[0][0]).toBe(mocks.save.mock.calls[1][0]);
  });
});

it("reveals optional context without losing it when collapsed", async () => {
 render(<TestimonyStep initialCase={fictionalReport} />);
 expect(screen.queryByLabelText("Who was involved, if known?")).not.toBeInTheDocument();
 await userEvent.click(screen.getByRole("button", {name:"Add details (optional)"}));
 expect(screen.getByLabelText("Who was involved, if known?")).toHaveValue("Unknown person");
 await userEvent.clear(screen.getByLabelText("Who was involved, if known?"));
 await userEvent.type(screen.getByLabelText("Who was involved, if known?"), "A fictional person");
 await userEvent.click(screen.getByRole("button", {name:"Hide optional details"}));
 await userEvent.click(screen.getByRole("button", {name:"Add details (optional)"}));
 expect(screen.getByLabelText("Who was involved, if known?")).toHaveValue("A fictional person");
});

it("restores private intake preferences and sends their version with the story", async () => {
 mocks.save.mockResolvedValue(fictionalReport);
 const intake={...emptyIntake(),safe_to_contact:"declined" as const,desired_outcome:"Help ending fictional harassment"};
 render(<TestimonyStep initialCase={fictionalReport} initialIntake={{intake,version:2,can_edit:true,safety_review_requested:false}}/>);
 expect(screen.queryByRole("combobox",{name:"Is it safe for staff to contact you outside the app?"})).not.toBeInTheDocument();
 await userEvent.click(screen.getByRole("button",{name:"Safety and contact (optional)"}));
 expect(screen.getByRole("combobox",{name:"Is it safe for staff to contact you outside the app?"})).toHaveValue("declined");
 await userEvent.click(screen.getByRole("button",{name:"Hide safety and contact"}));
 await userEvent.click(screen.getAllByRole("button",{name:/continue/i})[0]);
 await waitFor(()=>expect(mocks.save).toHaveBeenCalled());
 expect(mocks.save.mock.calls[0][1]).toMatchObject({intake_context:intake,expected_intake_version:2});
});
