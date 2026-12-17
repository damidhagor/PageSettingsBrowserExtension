import { expect, test } from "./extension.js";
import { openPopup } from "./site.js";

test("the popup shows the blocked view on a page it may not script", async ({
    context,
    popupUrl,
    page,
}) => {
    await page.goto("chrome://version/");
    const popup = await openPopup(context, popupUrl, page);

    await expect(popup.locator("#blockedMsg")).toBeVisible();
    for (const id of ["#zoomTb", "#scrollXTb", "#scrollYTb", "#elementsQueryTb"]) {
        await expect(popup.locator(id)).toBeDisabled();
    }
    for (const id of ["#getBtn", "#setBtn", "#resetBtn", "#saveBtn1"]) {
        await expect(popup.locator(id)).toBeDisabled();
    }
    await expect(popup.locator("#backupBtn1")).toBeEnabled();
    await expect(popup.locator("#statusLbl")).toHaveText("");
});
