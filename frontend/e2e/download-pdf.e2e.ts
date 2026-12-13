import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test.describe("Download PDF", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("button is visible without scrolling when the creator opens", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Mutual NDA Creator" })).toBeVisible();

    await expect(page.getByRole("button", { name: "Download PDF" })).toBeInViewport();
  });

  test("button stays visible while filling in fields further down the form", async ({ page }) => {
    await page.getByRole("heading", { name: "Party 1" }).scrollIntoViewIfNeeded();

    await expect(page.getByRole("button", { name: "Download PDF" })).toBeInViewport();
  });

  test("downloads a PDF of the agreement", async ({ page }) => {
    await page.getByLabel("Governing Law (state)").fill("Delaware");

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download PDF" }).click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe("Mutual-NDA.pdf");
    const pdf = await readFile(await download.path());
    expect(pdf.subarray(0, 5).toString("latin1")).toBe("%PDF-");
    expect(pdf.length).toBeGreaterThan(5_000);
  });
});
