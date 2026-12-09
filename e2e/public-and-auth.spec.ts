import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("the landing page and authentication entry point are reachable", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Adàbà AI/);

  await page.goto("/login");
  await expect(page.getByRole("main")).toBeVisible();

  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);
  await expect(
    page.getByRole("heading", { name: "Forgot your password?" }),
  ).toBeVisible();
});

test("protected survivor routes redirect to authentication", async ({ page }) => {
  await page.goto("/survivor/dashboard");
  await expect(page).toHaveURL(/\/login\?redirectTo=/);
});

test("public entry points have no automatically detectable accessibility violations", async ({
  page,
}) => {
  for (const path of ["/", "/login", "/forgot-password"]) {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations, `${path} accessibility violations`).toEqual([]);
  }
});
