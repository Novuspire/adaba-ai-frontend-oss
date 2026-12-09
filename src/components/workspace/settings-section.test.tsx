// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
const mocks = vi.hoisted(() => ({ patch: vi.fn(), request: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mocks.refresh }) }));
vi.mock("@/features/users/api", () => ({ patchCurrentUser: mocks.patch }));
vi.mock("@/features/workspace/client", () => ({ workspaceRequest: mocks.request }));
import { WorkspaceSettingsSection } from "./settings-section";
const prefs = { cases: true, messages: true, feedback: true };
function mount() { render(<QueryClientProvider client={new QueryClient()}><WorkspaceSettingsSection dashboard="lawyer" user={{ id:"5a4f6e98-5985-4ac9-b91c-13099749ecb0",email:"lawyer@example.com",first_name:"Test",last_name:"Lawyer",date_added:"2026-10-23",last_updated:"2026-10-23" }} preferences={prefs} error={null} /></QueryClientProvider>); }
beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);
it("saves profile names and refreshes the header, preserving professional profile access", async () => {
  mocks.patch.mockResolvedValue({}); mount();
  await userEvent.clear(screen.getByLabelText("First name")); await userEvent.type(screen.getByLabelText("First name"),"Updated");
  await userEvent.click(screen.getByRole("button",{name:"Save profile"}));
  await waitFor(() => expect(mocks.patch).toHaveBeenCalledWith({first_name:"Updated",last_name:"Lawyer"}));
  expect(mocks.refresh).toHaveBeenCalled(); expect(screen.getByRole("link",{name:/professional profile/})).toHaveAttribute("href","/legal/profile");
});
it("saves notification preferences and preserves unsaved choices after a failure", async () => {
  mocks.request.mockRejectedValueOnce(new Error("Please retry")); mount();
  await userEvent.click(screen.getByLabelText("Routine case updates")); await userEvent.click(screen.getByRole("button",{name:"Save preferences"}));
  expect(await screen.findByRole("alert")).toHaveTextContent("Please retry");
  expect(screen.getByLabelText("Routine case updates")).not.toBeChecked();
  mocks.request.mockResolvedValueOnce({...prefs,cases:false});
  await userEvent.click(screen.getByRole("button",{name:"Save preferences"}));
  expect(await screen.findByRole("status")).toHaveTextContent("Notification preferences saved");
});

it("loads the survivor alias and saves edits without requiring a legal name", async () => {
  mocks.patch.mockResolvedValue({});
  render(<QueryClientProvider client={new QueryClient()}><WorkspaceSettingsSection dashboard="survivor" user={{ id:"5a4f6e98-5985-4ac9-b91c-13099749ecb0",email:"survivor@example.com",first_name:null,last_name:null,survivor_alias:"Riverbird",date_added:"2026-10-23",last_updated:"2026-10-23" }} preferences={prefs} error={null} /></QueryClientProvider>);
  const user = userEvent.setup(), alias = screen.getByLabelText("Alias (optional)");
  expect(alias).toHaveValue("Riverbird");
  expect(alias).toHaveAccessibleDescription(/existing and new cases, messages and feedback/);
  await user.clear(alias); await user.type(alias, "  Bluebird  ");
  await user.click(screen.getByRole("button", { name: "Save profile" }));
  await waitFor(() => expect(mocks.patch).toHaveBeenCalledWith({survivor_alias:"Bluebird"}));
  expect(await screen.findByRole("status")).toHaveTextContent("Profile saved.");
  await user.clear(alias); await user.click(screen.getByRole("button", { name: "Save profile" }));
  await waitFor(() => expect(mocks.patch).toHaveBeenLastCalledWith({survivor_alias:null}));
});

it("keeps alias fields out of lawyer settings", () => {
  mount();
  expect(screen.queryByLabelText("Alias (optional)")).not.toBeInTheDocument();
});
