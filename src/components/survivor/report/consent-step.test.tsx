// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ConsentStep } from "@/components/survivor/report/consent-step";
const mocks = vi.hoisted(() => ({ push: vi.fn(), save: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("@/features/consent/api", () => ({ postConsentAcceptance: mocks.save }));

afterEach(cleanup);
beforeEach(() => { mocks.push.mockReset(); mocks.save.mockReset(); });

async function acceptRequired(user: ReturnType<typeof userEvent.setup>) {
  for (const checkbox of screen.getAllByRole("checkbox").filter(box => !box.closest("label")?.textContent?.includes("(Optional)"))) await user.click(checkbox);
}

describe("saved report consent", () => {
  it("starts with AI assessment on and records it after explicit confirmation", async () => {
    const user = userEvent.setup();
    mocks.save.mockResolvedValue({ id: "receipt" });
    render(<ConsentStep />);
    expect(screen.getByRole("switch", { name: "AI case assessment" })).toBeChecked();
    expect(screen.getByRole("button", { name: "Agree to AI assessment and continue" })).toBeDisabled();
    await acceptRequired(user);
    expect(mocks.save).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Agree to AI assessment and continue" }));
    await waitFor(() => expect(mocks.save).toHaveBeenCalledWith(expect.objectContaining({
      aiCaseAssessment: true, aiTimelineProcessing: false,
    })));
  });

  it("opens testimony with both AI choices declined", async () => {
    const user = userEvent.setup();
    mocks.save.mockResolvedValue({ id: "receipt" });
    render(<ConsentStep />);
    await user.click(screen.getByRole("switch", { name: "AI case assessment" }));
    expect(screen.getByRole("switch", { name: "AI case assessment" })).not.toBeChecked();
    await acceptRequired(user);
    await user.click(screen.getByRole("button", { name: "Continue without AI assessment" }));
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith(expect.stringMatching(/^\/survivor\/reports\/new\/testimony\?caseId=/)));
    expect(mocks.save).toHaveBeenCalledWith({ version: "2026-11-27-v3", caseId: expect.any(String), encryptedStorage: true,
      editBeforeSubmission: true, legalSupportSharing: true, aiTimelineProcessing: false, aiCaseAssessment: false });
  });

  it("allows choosing human assessment directly and restores that choice for a saved draft", async () => {
    const user = userEvent.setup();
    mocks.save.mockResolvedValue({ id: "receipt" });
    const first = render(<ConsentStep />);
    await acceptRequired(user);
    await user.click(screen.getByRole("button", { name: "Continue without AI assessment" }));
    await waitFor(() => expect(mocks.save).toHaveBeenCalledWith(expect.objectContaining({ aiCaseAssessment: false })));
    first.unmount();
    render(<ConsentStep caseId="9414e828-13dc-44d8-9e87-e62b4b959629" savedChoices={{ aiCaseAssessment: false, aiTimelineProcessing: true }} />);
    expect(screen.getByRole("switch", { name: "AI case assessment" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: /suggest a timeline/ })).toBeChecked();
    expect(screen.getByRole("button", { name: "Continue without AI assessment" })).toBeEnabled();
  });

  it("keeps consent available for retry when the service fails", async () => {
    const user = userEvent.setup();
    mocks.save.mockRejectedValue(new Error("upstream timeout"));
    render(<ConsentStep />);
    await acceptRequired(user);
    await user.click(screen.getByRole("button", { name: "Agree to AI assessment and continue" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("We couldn’t save your consent");
    expect(mocks.push).not.toHaveBeenCalled();
    expect(screen.getAllByRole("checkbox", { checked: true })).toHaveLength(3);
  });
});
