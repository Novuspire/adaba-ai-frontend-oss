// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { LegalNameSharing } from "./legal-name-sharing";
import { browserApiRequest } from "@/lib/api/browser";
vi.mock("@/lib/api/browser", () => ({ browserApiRequest: vi.fn() }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });
const token = "a".repeat(64);
const receipt = { legal_name: "Fictional Full Name", lawyer_name: "Test Lawyer", confirmation_token: token, shared: false };
function show(audience: "survivor" | "lawyer", onMessages?: () => void) {
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><LegalNameSharing caseId="fictional-case" audience={audience} onMessages={onMessages} /></QueryClientProvider>);
}
it("keeps the name hidden until opened and requires an explicit share action with the current receipt", async () => {
  let shared = false;
  vi.mocked(browserApiRequest).mockImplementation(async (_path, options) => {
    if (options?.method === "PUT") shared = true;
    if (options?.method === "DELETE") shared = false;
    return { ...receipt, shared };
  });
  const user = userEvent.setup(); show("survivor");
  expect(browserApiRequest).not.toHaveBeenCalled();
  expect(screen.queryByDisplayValue(receipt.legal_name)).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Review name sharing" }));
  await screen.findByDisplayValue(receipt.legal_name);
  expect(screen.getByRole("textbox", { name: "Full legal name" })).toHaveAttribute("readonly");
  expect(vi.mocked(browserApiRequest).mock.calls.some(([, init]) => init?.method === "PUT")).toBe(false);
  expect(screen.getByRole("link", { name: "Edit in profile" })).toHaveAttribute("href", "/survivor/profile");
  await user.click(screen.getByRole("button", { name: "Share legal name" }));
  await screen.findByText("Shared privately with your assigned lawyer.");
  expect(browserApiRequest).toHaveBeenCalledWith("/api/cases/fictional-case/legal-name", { method: "PUT", body: JSON.stringify({ confirmation_token: token }) });
  await user.click(screen.getByRole("button", { name: "Stop sharing name" }));
  await screen.findByRole("button", { name: "Share legal name" });
  expect(browserApiRequest).toHaveBeenCalledWith("/api/cases/fictional-case/legal-name", { method: "DELETE" });
  await user.click(screen.getByRole("button", { name: "Close" }));
  expect(screen.queryByDisplayValue(receipt.legal_name)).not.toBeInTheDocument();
});
it("gives the lawyer a case-message action when no name is shared, without survivor consent controls", async () => {
  vi.mocked(browserApiRequest).mockResolvedValue({ legal_name: null, lawyer_name: null, confirmation_token: null, shared: false });
  const onMessages = vi.fn(), user = userEvent.setup(); show("lawyer", onMessages);
  await user.click(screen.getByRole("button", { name: "View name-sharing status" }));
  await screen.findByText("A legal name has not been shared for this case.");
  expect(screen.queryByRole("button", { name: "Share legal name" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Stop sharing name" })).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Ask in Messages" }));
  expect(onMessages).toHaveBeenCalledOnce();
  expect(browserApiRequest).toHaveBeenCalledTimes(1);
});
it("hides a previously shared name if a permissions refresh fails", async () => {
  vi.mocked(browserApiRequest).mockResolvedValueOnce({ ...receipt, shared: true }).mockRejectedValue(new Error("No longer assigned"));
  const user = userEvent.setup(); show("lawyer");
  await user.click(screen.getByRole("button", { name: "View name-sharing status" }));
  await screen.findByDisplayValue(receipt.legal_name);
  expect(screen.getByRole("textbox", { name: "Shared legal name" })).toHaveAttribute("readonly");
  await user.click(screen.getByRole("button", { name: "Close" }));
  await user.click(screen.getByRole("button", { name: "View name-sharing status" }));
  await screen.findByRole("alert");
  await waitFor(() => expect(screen.queryByDisplayValue(receipt.legal_name)).not.toBeInTheDocument());
});
