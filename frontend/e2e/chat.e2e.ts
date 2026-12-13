import { expect, test } from "@playwright/test";
import { mockChat, signIn } from "./helpers";

test.describe("AI chat", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("the assistant opens the conversation and there is no form to fill in", async ({ page }) => {
    await expect(page.getByRole("log")).toContainText("who are the two parties");
    await expect(page.getByLabel("Governing Law (state)")).toHaveCount(0);
  });

  test("the reply appears in the chat and its answers fill in the agreement", async ({ page }) => {
    await mockChat(page, "Thanks! What is Jane's title?", {
      governingLaw: "California",
      party1: { name: "Jane Doe", title: "", company: "Acme Inc", noticeAddress: "" },
    });

    await page.getByLabel("Message").fill("Jane Doe from Acme Inc, under California law.");
    await page.getByLabel("Message").press("Enter");

    const log = page.getByRole("log");
    await expect(log).toContainText("Jane Doe from Acme Inc, under California law.");
    await expect(log).toContainText("Thanks! What is Jane's title?");
    await expect(page.getByLabel("Message")).toHaveValue("");
    await expect(page.getByText("Governing Law: California")).toBeVisible();
    await expect(page.getByRole("cell", { name: "Acme Inc" })).toBeVisible();
  });

  test("sends the whole conversation and the current fields with each message", async ({ page }) => {
    await mockChat(page, "Got it.", { jurisdiction: "New Castle, DE" });
    await page.getByLabel("Message").fill("Courts in New Castle, DE.");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByRole("log")).toContainText("Got it.");

    const requestPromise = page.waitForRequest("**/api/chat/nda");
    await page.getByLabel("Message").fill("No modifications.");
    await page.getByRole("button", { name: "Send" }).click();
    const body = (await requestPromise).postDataJSON();

    expect(body.messages.map((m: { role: string }) => m.role)).toEqual([
      "assistant",
      "user",
      "assistant",
      "user",
    ]);
    expect(body.messages.at(-1).content).toBe("No modifications.");
    expect(body.fields.jurisdiction).toBe("New Castle, DE");
  });

  test("shows the error and keeps the message when the assistant fails", async ({ page }) => {
    await page.route("**/api/chat/nda", (route) =>
      route.fulfill({ status: 502, json: { detail: "The AI assistant failed to respond. Please try again." } }),
    );

    await page.getByLabel("Message").fill("Acme and Globex.");
    await page.getByRole("button", { name: "Send" }).click();

    await expect(
      page.getByRole("alert").filter({ hasText: "The AI assistant failed to respond. Please try again." }),
    ).toBeVisible();
    await expect(page.getByLabel("Message")).toHaveValue("Acme and Globex.");
    await expect(page.getByRole("log")).not.toContainText("Acme and Globex.");
  });
});
