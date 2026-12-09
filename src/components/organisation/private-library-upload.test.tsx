// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import { PrivateLibraryUpload } from "./private-library-upload";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
const mocks = vi.hoisted(() => ({ request: vi.fn(), stage: vi.fn() }));
vi.mock("@/lib/api/browser", () => ({ browserApiRequest: mocks.request }));
vi.mock("@/lib/ai/library-upload", async original => ({ ...await original<typeof import("@/lib/ai/library-upload")>(), stageLibraryDocument: mocks.stage }));
afterEach(cleanup);
const providerFilesPath = "/api/library/references/provider-documents";
const uploadPath = "/api/organisation/sandbox/documents";
const settingsPath = "/api/library/references/settings";
const defaultJurisdiction = { default_jurisdiction: "TEST" };
const emptyLibrary = { documents: [], next_cursor: null };
beforeEach(() => {
  vi.resetAllMocks();
  mocks.request.mockImplementation(async (path: string) => {
    if (path === providerFilesPath) return emptyLibrary;
    if (path === settingsPath) return defaultJurisdiction;
    return [];
  });
});
const first = new File(["Fictional first document"], "first.txt", { type: "text/plain" });
const second = new File(["Fictional second document"], "second.md", { type: "text/markdown" });
function accepted(id: string, file: File) { return { id, library: "private", filename: file.name, status: "accepted", receiptId: id, message: "" }; }
function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<PrivateLibraryUpload />, { wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
}
async function labelBatch() {
  await userEvent.click(screen.getByText("Set shared details for this batch"));
  fireEvent.change(screen.getAllByLabelText("Version or edition")[0], { target: { value: "TEST-v1" } });
  fireEvent.change(screen.getAllByLabelText("Issue types")[0], { target: { value: "Harassment, Privacy" } });
  await userEvent.click(screen.getByRole("button", { name: "Apply to selected documents" }));
}
it("keeps multiple selection and per-file progress for background ingestion", async () => {
  mocks.stage.mockImplementation(async (id, file, _signal, progress) => { progress(63); return accepted(id, file); });
  mount();
  await userEvent.click(screen.getByText("Add documents", { exact: true }));
  const user = userEvent.setup();
  await user.upload(screen.getByLabelText("Choose files"), [first, second]);
  await user.click(screen.getByRole("button", { name: "Upload 2 documents" }));
  expect(mocks.stage).not.toHaveBeenCalled();
  await labelBatch();
  await user.click(screen.getByRole("button", { name: "Upload 2 documents" }));
  await screen.findByText("2 of 2 accepted for indexing");
  expect(mocks.stage).toHaveBeenCalledTimes(2);
  expect(mocks.stage.mock.calls.map(call => call[1].name)).toEqual([first.name, second.name]);
  expect(mocks.stage.mock.calls[0][4]).toMatchObject({ source_title: "first", jurisdiction: "TEST", source_version: "TEST-v1", issue_types: ["Harassment", "Privacy"] });
});
it("restores backend status and never automatically retries uncertain delivery", async () => {
  mocks.request.mockImplementation(async (path: string) => path === providerFilesPath
    ? emptyLibrary
    : [{ id: "pending", filename: "prior.pdf", status: "unconfirmed", message: "Check retrieval first" }]);
  mount();
  await screen.findByText("prior.pdf");
  expect(screen.getByText("Check library")).toBeInTheDocument();
  expect(mocks.stage).not.toHaveBeenCalled();
});
it("keeps selected documents when the upload form is closed and reopened", async () => {
  mount();
  const add = screen.getByText("Add documents", { exact: true });
  expect(screen.getByLabelText("Choose files")).not.toBeVisible();
  await userEvent.click(add);
  await userEvent.upload(screen.getByLabelText("Choose files"), [first, second]);
  await userEvent.click(add);
  expect(screen.getByLabelText("Choose files")).not.toBeVisible();
  await userEvent.click(add);
  expect(screen.getByRole("button", { name: "Upload 2 documents" })).toBeEnabled();
});
it("accepts a 50 MB selection and flags larger files without sending them", async () => {
  const max = new File(["sample"], "treaty.pdf"); Object.defineProperty(max, "size", { value: 50 * 1024 * 1024 });
  const large = new File(["sample"], "too-large.pdf"); Object.defineProperty(large, "size", { value: 50 * 1024 * 1024 + 1 });
  mount();
  await userEvent.click(screen.getByText("Add documents", { exact: true }));
  await userEvent.upload(screen.getByLabelText("Choose files"), [max, large]);
  expect(screen.getByRole("button", { name: "Upload 1 document" })).toBeEnabled();
  expect(screen.getByText("Not uploaded")).toBeInTheDocument();
  expect(mocks.stage).not.toHaveBeenCalled();
});
it("pauses remaining files when a network error prevents confirmation", async () => {
  mocks.stage.mockRejectedValueOnce(new ApiError("Connection interrupted", 503));
  mocks.request.mockImplementation(async (path: string) => {
    if (path === providerFilesPath) return emptyLibrary;
    if (path === settingsPath) return defaultJurisdiction;
    if (path === uploadPath) return [];
    throw new Error();
  });
  mount();
  await userEvent.click(screen.getByText("Add documents", { exact: true }));
  await userEvent.upload(screen.getByLabelText("Choose files"), [first, second]);
  await labelBatch();
  await userEvent.click(screen.getByRole("button", { name: "Upload 2 documents" }));
  await waitFor(() => expect(mocks.stage).toHaveBeenCalledOnce());
  await screen.findByText("Upload paused. Remaining documents are still selected.");
  expect(screen.getByRole("button", { name: "Upload 1 document" })).toBeEnabled();
});

it("shows provider files without catalogue entries and can load another page", async () => {
  mocks.request.mockImplementation(async (path: string) => {
    if (path === providerFilesPath) {
      return { documents: [
        { document_id: "legacy-1", name: "00932aaf8e414232865f74dccc43116e.txt", size_bytes: 1024, display_title: "Earlier upload" },
        { document_id: "legacy-2", name: "78dddf6271f0449b82b45c9a3ff35731.pdf", size_bytes: 2048, display_title: null },
      ], next_cursor: "page+2" };
    }
    if (path === `${providerFilesPath}?cursor=page%2B2`) {
      return { documents: [{ document_id: "legacy-3", name: "Another upload.pdf", size_bytes: 2048 }], next_cursor: null };
    }
    return [];
  });
  mount();
  await screen.findByText("Earlier upload");
  expect(screen.getByText("Untitled PDF")).toBeInTheDocument();
  expect(screen.getByText("File ref. 78DDDF62")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Load more files" }));
  await screen.findByText("Another upload.pdf");
  expect(screen.getByText("Earlier upload")).toBeInTheDocument();
  expect(screen.queryByRole("tab", { name: "Document reviews" })).not.toBeInTheDocument();
});

it("removes selected files after one confirmation and keeps files whose removal failed", async () => {
  let docs = ["Alpha", "Beta", "Gamma"].map(title => ({ document_id: title, name: `${title}.pdf`, size_bytes: 100 }));
  const remove = vi.fn(async (id: string) => {
    if (id === "Beta") throw new ApiError("Could not remove", 502);
    docs = docs.filter(document => document.document_id !== id);
  });
  mocks.request.mockImplementation(async (path: string, options?: RequestInit) => {
    if (path === providerFilesPath) return { documents: docs, next_cursor: null };
    if (path === settingsPath) return defaultJurisdiction;
    if (options?.method === "DELETE") return remove(new URL(path, "http://localhost").searchParams.get("document_id") ?? "");
    return [];
  });
  mount();
  const user = userEvent.setup();
  await user.click(await screen.findByRole("checkbox", { name: "Select all files" }));
  await user.click(screen.getByRole("checkbox", { name: "Select Gamma.pdf" }));
  await user.click(screen.getByRole("button", { name: "Remove selected files" }));
  expect(remove).not.toHaveBeenCalled();
  await user.click(within(screen.getByRole("dialog", { name: "Remove 2 files?" }))
    .getByRole("button", { name: "Remove files from library" }));
  await screen.findByText("Confirmed 1 of 2 removals. Refresh files before retrying.");
  expect(remove.mock.calls).toEqual([["Alpha"], ["Beta"]]);
  expect(screen.queryByText("Alpha.pdf")).not.toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: "Select Beta.pdf" })).toBeChecked();
  expect(screen.getByRole("checkbox", { name: "Select Gamma.pdf" })).not.toBeChecked();
});

it("confirms a removal from the complete refreshed list when the response is lost", async () => {
  let docs = [{ document_id: "Alpha", name: "Alpha.pdf", size_bytes: 100 }];
  mocks.request.mockImplementation(async (path: string, options?: RequestInit) => {
    if (path === providerFilesPath) return { documents: docs, next_cursor: null };
    if (path === settingsPath) return defaultJurisdiction;
    if (options?.method === "DELETE") {
      docs = [];
      throw new ApiError("Could not confirm removal", 502);
    }
    return [];
  });
  mount();
  const user = userEvent.setup();
  await user.click(await screen.findByRole("checkbox", { name: "Select all files" }));
  await user.click(screen.getByRole("button", { name: "Remove selected files" }));
  await user.click(screen.getByRole("button", { name: "Remove file from library" }));
  await screen.findByText("1 file removed. Search updates when the library syncs.");
  expect(screen.queryByText("Alpha.pdf")).not.toBeInTheDocument();
});

it("saves a title and jurisdiction override and keeps the version visible", async () => {
  let docs = [{
    document_id: "fictional", name: "Fictional.pdf", size_bytes: 100, use_for_triage: true,
    source_details: {
      source_title: "Example", jurisdiction: "Nigeria", source_version: "2024 edition",
      issue_types: ["Privacy"], provision: "", source_type: "law", fictional: true,
    },
  }];
  mocks.request.mockImplementation(async (path: string, options?: RequestInit) => {
    if (path === providerFilesPath) return { documents: docs, next_cursor: null };
    if (path === `${providerFilesPath}?document_id=fictional` && options?.method === "PATCH") {
      const payload = JSON.parse(String(options.body));
      docs = [{ ...docs[0], ...payload }];
      return docs[0];
    }
    if (options?.method === "DELETE") docs = [];
    return [];
  });
  mount();
  await userEvent.click(await screen.findByRole("button", { name: /Fictional.pdf/ }));
  expect(screen.getByText("Nigeria", { selector: "dd" })).toBeVisible();
  expect(screen.getByText("2024 edition", { exact: true })).toBeVisible();
  await userEvent.selectOptions(screen.getByLabelText("Jurisdiction override"), "Nigeria");
  await userEvent.type(screen.getByLabelText("State, province or district (optional)"), "Lagos State");
  await userEvent.click(screen.getByRole("button", { name: "Save jurisdiction" }));
  await screen.findByText("Jurisdiction saved.");
  expect(screen.getByText("Nigeria · Lagos State", { exact: true })).toBeVisible();
  await userEvent.type(screen.getByLabelText("Display title"), "Fictional sample");
  await userEvent.click(screen.getByRole("button", { name: "Save title" }));
  expect(await screen.findByRole("button", { name: /Fictional sample/ })).toBeInTheDocument();
  const triage = screen.getByRole("checkbox", { name: "Use for case triage" });
  expect(triage).toBeChecked();
  await userEvent.click(triage);
  await screen.findByText("Paused for case triage.");
  expect(triage).not.toBeChecked();
  expect(screen.getByRole("button", { name: /Fictional sample/ })).toBeInTheDocument();
  await userEvent.click(triage);
  await screen.findByText("Enabled for case triage.");
  expect(triage).toBeChecked();
  await userEvent.click(screen.getByRole("button", { name: "Remove file" }));
  expect(mocks.request.mock.calls.some(([, options]) => options?.method === "DELETE")).toBe(false);
  await userEvent.click(screen.getByRole("button", { name: "Remove from library" }));
  await screen.findByText("File removed. Search updates when the library syncs.");
  expect(screen.queryByText("Fictional sample")).not.toBeInTheDocument();
});

it("lets staff select regional jurisdictions for resources and uploads", async () => {
  let document = {
    document_id: "resource", name: "Background.pdf", size_bytes: 100,
    jurisdiction_override: null as string | null, use_for_triage: null,
    source_details: {
      source_title: "Background", jurisdiction: "Africa", source_version: "2024 edition",
      issue_types: ["Privacy"], provision: "", source_type: "resource", fictional: true,
    },
  };
  mocks.request.mockImplementation(async (path: string, options?: RequestInit) => {
    if (path === providerFilesPath) return { documents: [document], next_cursor: null };
    if (path === settingsPath) return { default_jurisdiction: "Nigeria" };
    if (path === `${providerFilesPath}?document_id=resource` && options?.method === "PATCH") {
      document = { ...document, ...JSON.parse(String(options.body)) };
      return document;
    }
    return [];
  });
  mocks.stage.mockImplementation(async (id, file) => accepted(id, file));
  mount();
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: /Background.pdf/ }));
  const jurisdiction = screen.getByRole("combobox", { name: "Jurisdiction override" });
  expect(jurisdiction).toHaveValue("Africa");
  expect(screen.queryByRole("checkbox", { name: "Use for case triage" })).not.toBeInTheDocument();
  await user.selectOptions(jurisdiction, "Europe");
  await user.click(screen.getByRole("button", { name: "Save jurisdiction" }));
  await screen.findByText("Jurisdiction saved.");
  expect(screen.getByText("Europe", { selector: "dd" })).toBeVisible();
  await user.selectOptions(jurisdiction, "");
  await user.click(screen.getByRole("button", { name: "Save jurisdiction" }));
  await screen.findByText("Africa", { selector: "dd" });

  await user.click(screen.getByText("Add documents", { exact: true }));
  await user.upload(screen.getByLabelText("Choose files"), first);
  await user.selectOptions(screen.getByRole("combobox", { name: "Jurisdiction" }), "Africa");
  await user.type(screen.getByLabelText("Version or edition"), "2024 edition");
  await user.type(screen.getByLabelText("Issue types"), "Privacy");
  await user.click(screen.getByRole("button", { name: "Upload 1 document" }));
  await screen.findByText("1 of 1 accepted for indexing");
  expect(mocks.stage.mock.calls[0][4]).toMatchObject({ jurisdiction: "Africa" });
});

it("prefills a legacy copy with the saved default and lets staff override it while uploading", async () => {
  let preferences = { default_jurisdiction: null as string | null };
  mocks.request.mockImplementation(async (path: string, options?: RequestInit) => {
    if (path === settingsPath) {
      if (options?.method === "PATCH") preferences = JSON.parse(String(options.body));
      return preferences;
    }
    if (path === providerFilesPath) return {
      documents: [{ document_id: "old", name: "old.pdf", display_title: "Legacy source", size_bytes: 100 }],
      next_cursor: null,
    };
    return [];
  });
  mocks.stage.mockImplementation(async (id, file) => accepted(id, file));
  mount();
  const defaultSelect = screen.getByLabelText("Default jurisdiction");
  await waitFor(() => expect(defaultSelect).toBeEnabled());
  await userEvent.selectOptions(defaultSelect, screen.getByRole("option", { name: "Other" }));
  await userEvent.type(screen.getByLabelText("Jurisdiction name"), "International");
  await userEvent.click(screen.getByRole("button", { name: "Save default" }));
  await screen.findByText("Default jurisdiction saved.");
  expect(preferences.default_jurisdiction).toBe("International");
  await userEvent.selectOptions(defaultSelect, "Nigeria");
  await userEvent.click(screen.getByRole("button", { name: "Save default" }));
  await screen.findByText("Default jurisdiction saved.");
  await userEvent.click(await screen.findByRole("button", { name: /Legacy source/ }));
  expect(screen.getAllByText("Not set", { exact: true })).toHaveLength(2);
  await userEvent.click(screen.getByRole("button", { name: "Upload with source details" }));
  const input = screen.getByLabelText("Choose file");
  expect(input).toHaveFocus();
  await userEvent.upload(input, first);
  const documentFields = within(screen.getByRole("group", { name: "Document details" }));
  const jurisdiction = documentFields.getByLabelText("Jurisdiction", { exact: true });
  expect(jurisdiction).toHaveValue("Nigeria");
  expect(screen.getByLabelText("Title", { exact: true })).toHaveValue("Legacy source");
  await userEvent.type(documentFields.getByLabelText("State, province or district (optional)"), "Lagos State");
  await userEvent.type(screen.getByLabelText("Version or edition"), "2024 edition");
  await userEvent.type(screen.getByLabelText("Issue types"), "Privacy");
  await userEvent.click(screen.getByRole("button", { name: "Upload 1 document" }));
  await screen.findByText("1 of 1 accepted for indexing");
  expect(mocks.stage.mock.calls[0][4]).toMatchObject({ jurisdiction: "Nigeria · Lagos State", source_version: "2024 edition" });
  expect(defaultSelect).toHaveValue("Nigeria");
});
