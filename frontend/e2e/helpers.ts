import { expect, type Page } from "@playwright/test";

export async function signIn(page: Page, name = "Ada Lovelace", email = "ada@example.com"): Promise<void> {
  await page.goto("/");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/app\/$/);
}
