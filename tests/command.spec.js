import { expect, test } from "./extension.js";
import { getZoom, readPage, serveSite, siteHost, sitePermissions, siteUrl } from "./site.js";

test.use({ hostPermissions: sitePermissions });

test.beforeEach(async ({ context }) => {
    await serveSite(context);
});

test("the keyboard command applies the stored settings to the page", async ({
    serviceWorker,
    page,
}) => {
    await page.goto(siteUrl);
    await serviceWorker.evaluate(
        (host) =>
            chrome.storage.sync.set({
                [host]: { zoomFactor: 1.25, scrollX: 0, scrollY: 250, elements: ".text" },
            }),
        siteHost,
    );

    // Playwright cannot press a browser shortcut, so the test fires the command's event itself.
    await serviceWorker.evaluate(() => chrome.commands.onCommand.dispatch("load-apply"));

    await expect
        .poll(() => readPage(page))
        .toEqual({ scrollX: 0, scrollY: 250, ad: "block", text: "none" });
    expect(await getZoom(serviceWorker, page)).toBe(1.25);
});
