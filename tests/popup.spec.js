import { expect, popupUrl, test } from "./extension.js";

test("the popup opens", async ({ page }) => {
    await page.goto(popupUrl);
    await expect(page.getByRole("heading", { name: "Page Settings" })).toBeVisible();
});
