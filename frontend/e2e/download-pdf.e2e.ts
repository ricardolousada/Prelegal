import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { mockChat, signIn } from "./helpers";

test.describe("Download PDF", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("button is visible without scrolling when the creator opens", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Mutual NDA Creator" })).toBeVisible();

    await expect(page.getByRole("button", { name: "Download PDF" })).toBeInViewport();
  });

  test("button stays visible after a long reply from the assistant", async ({ page }) => {
    const longReply = Array.from({ length: 30 }, (_, i) => `- Detail ${i + 1} recorded.`).join("\n");
    await mockChat(page, longReply, {});
    await page.getByLabel("Message").fill("Here are all the details.");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByRole("log")).toContainText("Detail 30 recorded.");

    await expect(page.getByRole("button", { name: "Download PDF" })).toBeInViewport();
  });

  test("downloads a PDF of the agreement filled in through the chat", async ({ page }) => {
    await mockChat(page, "Delaware it is.", { governingLaw: "Delaware" });
    await page.getByLabel("Message").fill("Use Delaware law.");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText("Governing Law: Delaware")).toBeVisible();

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download PDF" }).click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe("Mutual-NDA.pdf");
    const pdf = await readFile(await download.path());
    expect(pdf.subarray(0, 5).toString("latin1")).toBe("%PDF-");
    expect(pdf.length).toBeGreaterThan(5_000);
  });
});
