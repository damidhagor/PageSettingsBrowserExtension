import { readFile } from "node:fs/promises";
import { expect, popupUrl, test } from "./extension.js";

test("exporting downloads the settings as a JSON file", async ({ page }) => {
    const settings = {
        "example.com": { zoomFactor: 1.5, scrollX: 0, scrollY: 200, elements: "#header" },
    };
    await page.clock.setFixedTime(new Date(2026, 11, 16, 9, 5, 7));
    await page.goto(popupUrl);
    await page.evaluate((items) => chrome.storage.sync.set(items), settings);

    const downloadPromise = page.waitForEvent("download");
    await page.locator("#backupBtn1").click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe("page-settings-export-2026-12-16-090507.json");
    const content = JSON.parse(await readFile(await download.path(), "utf8"));
    expect(content).toEqual({ version: "1", settings });
});
