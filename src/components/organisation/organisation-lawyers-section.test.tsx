// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LawyerMember } from "@/features/lawyer-profile/schemas";
import { ApiError } from "@/lib/api/client";
const mocks = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("@/lib/api/browser", () => ({ browserApiRequest: mocks.request }));
import { OrganisationLawyersSection } from "./organisation-lawyers-section";
const member: LawyerMember = {
  id: "b7e572ea-a98f-4589-b57d-3043fe6b7b28", name: "Fictional Invited Lawyer", email: "lawyer@example.invalid",
  profile: { country: "", city: "", professional_title: "", practising_jurisdiction: "", registration_body: "", year_of_call: "", registration_number: "", status: "unverified", verified_at: null, missing_fields: ["country"] },
  assigned_cases: [], registered_at: null, profile_updated_at: null,
};
let client: QueryClient;
beforeEach(() => { mocks.request.mockReset(); client = new QueryClient({ defaultOptions: { queries: { retry: false } } }); });
afterEach(() => { cleanup(); client.clear(); });
function mount() { render(<QueryClientProvider client={client}><OrganisationLawyersSection initialLawyers={[member]} initialError={null} /></QueryClientProvider>); }
describe("saved organization lawyer directory", () => {
  it("reflects profile completion and persisted assignments after refresh", async () => {
    mocks.request.mockResolvedValue([member]);
    mount();
    expect(screen.getByRole("button", { name: "Complete profile before assignment" })).toBeDisabled();
    const saved: LawyerMember = { ...member, profile: { ...member.profile, status: "verified", country: "Test country", city: "Test city", professional_title: "Fictional lawyer", verified_at: "2026-10-19T00:00:00Z", missing_fields: [] }, assigned_cases: [{ id: "a1138bcf-d6eb-48fb-90dd-0fb234a0455c", case_no: "FICTIONAL-001", alias: "Test survivor", status: "lawyer_assigned" }] };
    await waitFor(() => expect(screen.getByRole("button", { name: "Refresh profiles" })).toBeEnabled());
    mocks.request.mockResolvedValue([saved]);
    fireEvent.click(screen.getByRole("button", { name: "Refresh profiles" }));
    expect(await screen.findByRole("button", { name: /Assign case/ })).toHaveAttribute("href", "/organisation/cases?filter=unassigned");
    expect(screen.getByRole("link", { name: "FICTIONAL-001" })).toHaveAttribute("href", `/organisation/cases/${saved.assigned_cases[0].id}`);
    expect(screen.getByText("Test survivor")).toBeInTheDocument();
    expect(screen.queryByText("Amina Okafor")).not.toBeInTheDocument();
    expect(mocks.request).toHaveBeenCalledWith("/api/staff/lawyers", expect.objectContaining({ signal: expect.any(AbortSignal) }));
  });
  it("removes old directory content on permission loss instead of presenting stale profiles", async () => {
    mocks.request.mockRejectedValue(new ApiError("Organization access is required.", 403));
    mount();
    expect(await screen.findByRole("alert")).toHaveTextContent("Organization access is required.");
    expect(screen.queryByText("Fictional Invited Lawyer")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Complete profile before assignment" })).not.toBeInTheDocument();
  });
});
