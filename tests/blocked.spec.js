import { readFile } from "node:fs/promises";
import { expect, test } from "./extension.js";
import { openPopup, readPage, serveSite, sitePermissions, siteUrl } from "./site.js";

test.use({ hostPermissions: sitePermissions });

test.beforeEach(async ({ context }) => {
    await serveSite(context);
});

const fields = ["#zoomTb", "#scrollXTb", "#scrollYTb", "#elementsQueryTb"];
const pageActions = ["#getBtn", "#setBtn", "#resetBtn"];
const saveActions = ["#saveBtn1", "#saveGroup .toggle", "#saveBtn2", "#loadBtn", "#clearBtn"];
const backupActions = ["#backupBtn1", "#backupGroup .toggle", "#backupBtn2", "#restoreBtn"];

// Pages the extension may not script, with the website the popup shows for them:
// "unknown" where it may not read the URL, the extension's ID for its own pages.
const blockedPages = [
    { name: "a browser page", url: () => "chrome://version/", website: () => "unknown" },
    { name: "a blank page", url: () => "about:blank", website: () => "unknown" },
    {
        name: "an extension page",
        url: ({ popupUrl }) => popupUrl,
        website: ({ popupUrl }) => new URL(popupUrl).hostname,
    },
];

for (const blocked of blockedPages) {
    test(`the popup shows the blocked view on ${blocked.name}`, async ({
        context,
        popupUrl,
        page,
    }) => {
        await page.goto(blocked.url({ popupUrl }));
        const popup = await openPopup(context, popupUrl, page);
        await expect(popup.locator("#blockedMsg")).toBeVisible();
        await expect(popup.locator("#websiteLbl")).toHaveValue(blocked.website({ popupUrl }));
        for (const id of [...fields, ...pageActions, ...saveActions]) {
            await expect(popup.locator(id)).toBeDisabled();
        }
        for (const id of backupActions) {
            await expect(popup.locator(id)).toBeEnabled();
        }
        await expect(popup.locator("#statusLbl")).toHaveText("");
    });
}

test("the popup does not show the blocked view on a page it may script", async ({
    context,
    popupUrl,
    page,
}) => {
    await page.goto(siteUrl);
    const popup = await openPopup(context, popupUrl, page);

    // The probe runs after the form is filled in and shows nothing when it passes.
    // Injections into a tab run in order, so once Set has changed the page, the probe is done.
    await popup.locator("#elementsQueryTb").fill(".ad");
    await popup.locator("#setBtn").click();
    await expect.poll(() => readPage(page)).toMatchObject({ ad: "none" });
    await expect(popup.locator("#blockedMsg")).toBeHidden();
    for (const id of [...fields, ...pageActions, ...saveActions, ...backupActions]) {
        await expect(popup.locator(id)).toBeEnabled();
    }
});

test("the export still works in the blocked view", async ({ context, popupUrl, page }) => {
    await page.goto("chrome://version/");
    const popup = await openPopup(context, popupUrl, page);
    await expect(popup.locator("#blockedMsg")).toBeVisible();

    const downloadPromise = popup.waitForEvent("download");
    await popup.locator("#backupBtn1").click();
    const download = await downloadPromise;

    expect(JSON.parse(await readFile(await download.path(), "utf8"))).toEqual({
        version: "1",
        settings: {},
    });
});
