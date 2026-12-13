import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test("redirects to the login screen when not signed in", async ({ page }) => {
  await page.goto("/app/");

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
});

test("shows validation errors for an empty form", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByText("Please enter your name.")).toBeVisible();
  await expect(page.getByText("Please enter a valid email address.")).toBeVisible();
});

test("signs in, keeps the session across reloads, and signs out", async ({ page }) => {
  await signIn(page, "Ada Lovelace");
  await expect(page.getByText("Ada Lovelace")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Mutual NDA Creator" })).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/app/");
  await expect(page).toHaveURL(/\/$/);
});
