import { expect, test } from "./extension.js";

test("the popup opens", async ({ page, popupUrl }) => {
    await page.goto(popupUrl);
    await expect(page.getByRole("heading", { name: "Page Settings" })).toBeVisible();
});
