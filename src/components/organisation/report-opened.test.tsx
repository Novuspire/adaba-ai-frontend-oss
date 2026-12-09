// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ request: vi.fn(), refresh: vi.fn() }));
vi.mock("@/lib/api/browser", () => ({ browserApiRequest: mocks.request }));
const router = { refresh: mocks.refresh };
vi.mock("next/navigation", () => ({ useRouter: () => router }));
import { ReportOpened } from "./report-opened";
afterEach(() => { cleanup(); vi.resetAllMocks(); });
it("persists opening the report and refreshes the queue; failed writes can be retried", async () => {
  mocks.request.mockRejectedValueOnce(new Error("Offline")).mockResolvedValue({ status: "under_review" });
  render(<QueryClientProvider client={new QueryClient()}><ReportOpened caseId="fictional-case" /></QueryClientProvider>);
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: "Retry status update" }));
  await waitFor(() => expect(mocks.refresh).toHaveBeenCalledTimes(1));
  expect(mocks.request).toHaveBeenLastCalledWith("/api/organisation/cases/fictional-case/opened", { method: "POST", body: "{}" });
});
