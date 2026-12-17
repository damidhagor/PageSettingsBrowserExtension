import { expect, test } from "./extension.js";
import { getZoom, readPage, serveSite, siteHost, sitePermissions, siteUrl } from "./site.js";

test.use({ hostPermissions: sitePermissions });

test.beforeEach(async ({ context }) => {
    await serveSite(context);
});

const stored = { zoomFactor: 1.25, scrollX: 0, scrollY: 250, elements: ".text" };
const appliedPage = { scrollX: 0, scrollY: 250, ad: "block", text: "none" };
const untouchedPage = { scrollX: 0, scrollY: 0, ad: "block", text: "block" };

async function writeStorage(serviceWorker, items) {
    await serviceWorker.evaluate((values) => chrome.storage.sync.set(values), items);
}

// Playwright cannot press a browser shortcut, so the tests fire the command's event themselves.
async function runCommand(serviceWorker) {
    await serviceWorker.evaluate(() => chrome.commands.onCommand.dispatch("load-apply"));
}

// Collects what the service worker logs, the only trace the command leaves on some pages.
function collectLogs(serviceWorker) {
    const logs = [];
    serviceWorker.on("console", (message) => logs.push(message.text()));
    return logs;
}

test("applies the stored settings of the active tab's website", async ({ serviceWorker, page }) => {
    await page.goto(siteUrl);
    await writeStorage(serviceWorker, { [siteHost]: stored });

    await runCommand(serviceWorker);

    await expect.poll(() => readPage(page)).toEqual(appliedPage);
    expect(await getZoom(serviceWorker, page)).toBe(1.25);
});

test("applies the defaults when nothing is stored for the website", async ({
    serviceWorker,
    page,
}) => {
    await page.goto(siteUrl);
    await writeStorage(serviceWorker, { [siteHost]: stored });
    await runCommand(serviceWorker);
    await expect.poll(() => readPage(page)).toEqual(appliedPage);
    await serviceWorker.evaluate(() => chrome.storage.sync.clear());

    await runCommand(serviceWorker);

    await expect.poll(() => readPage(page)).toEqual(untouchedPage);
    expect(await getZoom(serviceWorker, page)).toBe(1);
});

test("changes only the active tab", async ({ context, serviceWorker, page }) => {
    await page.goto(siteUrl);
    const activePage = await context.newPage();
    await activePage.goto(`${siteUrl}other`);
    await writeStorage(serviceWorker, { [siteHost]: stored });

    await runCommand(serviceWorker);

    await expect.poll(() => readPage(activePage)).toEqual(appliedPage);
    expect(await readPage(page)).toEqual(untouchedPage);
    expect(await getZoom(serviceWorker, page)).toBe(1);
});

// Known issue "Keyboard command without feedback" (CURRENT-STATE.md),
// pinned until the command gives feedback.
test.describe("on a page it may not script", () => {
    test("does nothing and only logs an error where it may read the URL", async ({
        context,
        popupUrl,
        serviceWorker,
        page,
    }) => {
        const logs = collectLogs(serviceWorker);
        await page.goto(siteUrl);
        await writeStorage(serviceWorker, { [siteHost]: stored });
        const extensionPage = await context.newPage();
        await extensionPage.goto(popupUrl);

        await runCommand(serviceWorker);

        await expect
            .poll(() => logs.some((log) => log.startsWith("Error applying settings:")))
            .toBe(true);
        expect(await readPage(page)).toEqual(untouchedPage);
    });

    test("does nothing and logs nothing on a browser page", async ({
        context,
        serviceWorker,
        page,
    }) => {
        const logs = collectLogs(serviceWorker);
        await page.goto(siteUrl);
        await writeStorage(serviceWorker, { [siteHost]: stored });
        const browserPage = await context.newPage();
        await browserPage.goto("chrome://version/");

        await runCommand(serviceWorker);
        // Nothing shows when the command ends, so a second one on the website marks the end:
        // the extension handles the commands' API calls in order.
        await page.bringToFront();
        await runCommand(serviceWorker);
        await expect.poll(() => readPage(page)).toEqual(appliedPage);

        expect(logs.filter((log) => log.startsWith("Command received:"))).toHaveLength(2);
        expect(logs.filter((log) => log.startsWith("Error"))).toEqual([]);
    });
});
