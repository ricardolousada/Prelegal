import { expect, type Page } from "@playwright/test";

/**
 * Answers every chat request with `reply`, merging `changes` into the fields the page sent,
 * so browser tests don't call the real LLM.
 */
export async function mockChat(page: Page, reply: string, changes: Record<string, unknown>): Promise<void> {
  await page.route("**/api/chat/nda", async (route) => {
    const { fields } = route.request().postDataJSON() as { fields: Record<string, unknown> };
    await route.fulfill({ json: { reply, fields: { ...fields, ...changes } } });
  });
}

export async function signIn(page: Page, name = "Ada Lovelace", email = "ada@example.com"): Promise<void> {
  await page.goto("/");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/app\/$/);
}
