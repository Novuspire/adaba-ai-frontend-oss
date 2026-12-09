// Opt-in local smoke check. Creates only a fictional account and report.
import { chromium, request, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";

const preview = process.env.ADABA_WIZARD_PREVIEW_URL;
const backend = process.env.ADABA_WIZARD_BACKEND_URL;
for (const value of [preview, backend]) {
  if (!value || !["127.0.0.1", "localhost"].includes(new URL(value).hostname)) {
    throw new Error("Both wizard check URLs must explicitly name localhost or 127.0.0.1.");
  }
}
const api = await request.newContext({ baseURL: backend });
let browser;
try {
  const signup = await api.post("/auth/signup", { data: {
    email: `wizard-${randomUUID()}@example.com`, password: `local-check-${randomUUID()}`,
    first_name: "Fictional", last_name: "Check",
  } });
  expect(signup.status()).toBe(201);
  const session = await signup.json();
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const context = await browser.newContext();
  await context.addCookies([{ name: "adaba_access_token", value: session.access_token, url: preview,
    httpOnly: true, sameSite: "Lax" }]);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const story = "This is a fictional engineering check. A person sent repeated unwanted messages last week. I asked them to stop.";
  await page.goto(`${preview}/survivor/reports/new`);
  for (const checkbox of await page.getByRole("checkbox").all()) await checkbox.check();
  await page.getByRole("button", { name: "I understand, continue" }).click();
  await expect(page).toHaveURL(/\/testimony$/);
  await page.getByRole("textbox", { name: "What happened?" }).fill(story);
  await page.getByRole("switch").uncheck();
  await page.getByRole("button", { name: "Save & continue" }).click();
  await expect(page).toHaveURL(/\/evidence\?caseId=/);
  const caseId = new URL(page.url()).searchParams.get("caseId");
  const pixel = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jQ1sAAAAASUVORK5CYII=", "base64");
  await page.getByLabel("Choose evidence files").setInputFiles({ name: "fictional-pixel.png", mimeType: "image/png", buffer: pixel });
  await page.getByRole("button", { name: "Save draft and exit" }).click();
  await expect(page).toHaveURL(`${preview}/survivor/cases/${caseId}`);
  await expect(page.getByText(story, { exact: true })).toBeVisible();
  await expect(page.getByText("fictional-pixel.png", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("Sharing with a lawyer is turned off for this report.")).toBeVisible();
  await page.getByRole("link", { name: "Continue your draft" }).click();
  await expect(page.getByRole("textbox", { name: "What happened?" })).toHaveValue(story);
  await expect(page.getByRole("switch")).not.toBeChecked();
  await page.getByRole("button", { name: "Save & continue" }).click();
  await expect(page).toHaveURL(/\/evidence\?caseId=/);
  await page.getByRole("textbox", { name: "Evidence URL or social media link" }).fill("https://example.com/fictional-evidence");
  await page.getByRole("button", { name: "Add link" }).click();
  await page.getByRole("button", { name: "Submit report" }).click();
  await expect(page).toHaveURL(`${preview}/survivor/cases/${caseId}`);
  await expect(page.getByText("Submitted", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "All cases" }).click();
  await expect(page.getByRole("link", { name: "View report" })).toHaveCount(1);
  const record = await api.get(`/cases/${caseId}`, { headers: { Authorization: `Bearer ${session.access_token}` } });
  expect(record.status()).toBe(200);
  const saved = await record.json();
  expect(saved.status).toBe("submitted");
  expect(saved.evidences.length).toBe(2);
  expect(saved.testimonies.length).toBe(1);
  expect(saved.testimonies[0].date).toBeNull();
  expect(saved.lawyer_sharing_allowed).toBe(false);
  expect(errors).toEqual([]);
  console.log("Local browser check passed: consent, story, file/link evidence, draft recovery, sharing choice, submission and actual case listing.");
} finally {
  await browser?.close();
  await api.dispose();
}
