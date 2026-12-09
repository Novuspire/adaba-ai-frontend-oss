// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ request: vi.fn(), fetch: vi.fn() }));
vi.mock("@/lib/api/browser", () => ({ browserApiRequest: mocks.request }));
vi.mock("@/components/cases/case-story-editor", () => ({ CaseStoryEditor: () => null }));
import { LawyerCaseTestimony } from "./lawyer-case-testimony";
afterEach(() => { cleanup(); vi.resetAllMocks(); vi.unstubAllGlobals(); });
it("shows saved recording sections even without a testimony attachment and loads them privately on demand", async () => {
  const sectionId = "11111111-1111-4111-8111-111111111111";
  mocks.request.mockResolvedValue({ version: 0, private_notes: "", reviewed_at: null, saved_at: null, assignment_token: "assigned", can_send: true,
    testimonies: [{ id: sectionId, text: "A fictional transcribed story.", submitted_at: "2026-11-30T10:00:00Z", media: null }],
    recordings: [{ id: sectionId, recording_id: sectionId, index: 0, created_at: "2026-11-30T10:00:00Z" }], clarifications: [] });
  const revoke = vi.fn();
  Object.defineProperty(URL, "createObjectURL", { value: () => "blob:private-recording", configurable: true });
  Object.defineProperty(URL, "revokeObjectURL", { value: revoke, configurable: true });
  vi.stubGlobal("fetch", mocks.fetch.mockRejectedValueOnce(new Error("Connection interrupted")).mockResolvedValue({ ok: true, blob: async () => new Blob(["fictional WAV"], { type: "audio/wav" }) }));
  const view = render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><LawyerCaseTestimony caseId="fictional-case" onEvidence={() => {}} /></QueryClientProvider>);
  const load = await screen.findByRole("button", { name: "Load recording 1 · part 1" });
  expect(screen.queryByText("No audio was submitted with this testimony.")).not.toBeInTheDocument();
  expect(screen.getByText("Available")).toBeInTheDocument();
  expect(mocks.fetch).not.toHaveBeenCalled();
  const user = userEvent.setup();
  await user.click(load);
  await screen.findByRole("alert");
  await user.click(load);
  await waitFor(() => expect(screen.getByLabelText("Recording 1 · Part 1")).toHaveAttribute("src", "blob:private-recording"));
  expect(mocks.fetch).toHaveBeenLastCalledWith(`/api/legal/cases/fictional-case/recordings/${sectionId}`, expect.objectContaining({ cache: "no-store" }));
  expect(screen.getByRole("link", { name: "Download recording 1 · part 1" })).toHaveAttribute("download");
  view.unmount();
  expect(revoke).toHaveBeenCalledWith("blob:private-recording");
});
