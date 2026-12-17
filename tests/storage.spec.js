import { expect, test } from "./extension.js";
import {
    fillFields,
    openPopup,
    readFields,
    readPage,
    serveSite,
    siteHost,
    sitePermissions,
    siteUrl,
} from "./site.js";

test.use({ hostPermissions: sitePermissions });

test.beforeEach(async ({ context }) => {
    await serveSite(context);
});

const stored = { zoomFactor: 1.5, scrollX: 10, scrollY: 300, elements: ".ad" };
const storedFields = { zoom: "150", scrollX: "10", scrollY: "300", elements: ".ad" };
const defaultFields = { zoom: "100", scrollX: "0", scrollY: "0", elements: "" };

async function readStorage(serviceWorker) {
    return serviceWorker.evaluate(() => chrome.storage.sync.get(null));
}

async function writeStorage(serviceWorker, items) {
    await serviceWorker.evaluate((values) => chrome.storage.sync.set(values), items);
}

async function openSaveMenuItem(popup, id) {
    await popup.locator("#saveGroup .toggle").click();
    await popup.locator(id).click();
}

test.describe("Store", () => {
    test("the save button stores the form under the website's hostname", async ({
        context,
        popupUrl,
        serviceWorker,
        page,
    }) => {
        await page.goto(siteUrl);
        const popup = await openPopup(context, popupUrl, page);

        await fillFields(popup, storedFields);
        await popup.locator("#saveBtn1").click();

        await expect.poll(() => readStorage(serviceWorker)).toEqual({ [siteHost]: stored });
        await expect(popup.locator("#statusLbl")).toHaveText("Saved");
    });

    test("the menu item stores the form like the save button", async ({
        context,
        popupUrl,
        serviceWorker,
        page,
    }) => {
        await page.goto(siteUrl);
        const popup = await openPopup(context, popupUrl, page);

        await fillFields(popup, storedFields);
        await openSaveMenuItem(popup, "#saveBtn2");

        await expect.poll(() => readStorage(serviceWorker)).toEqual({ [siteHost]: stored });
        await expect(popup.locator("#statusLbl")).toHaveText("Saved");
    });

    test("replaces the stored settings of the website and keeps other websites", async ({
        context,
        popupUrl,
        serviceWorker,
        page,
    }) => {
        const other = { zoomFactor: 2, scrollX: 0, scrollY: 0, elements: "" };
        await writeStorage(serviceWorker, { [siteHost]: stored, "other.test": other });
        await page.goto(siteUrl);
        const popup = await openPopup(context, popupUrl, page);

        await fillFields(popup, { zoom: "125" });
        await popup.locator("#saveBtn1").click();

        await expect
            .poll(() => readStorage(serviceWorker))
            .toEqual({ [siteHost]: { ...stored, zoomFactor: 1.25 }, "other.test": other });
    });

    test("stores the form, not the page", async ({ context, popupUrl, serviceWorker, page }) => {
        await page.goto(siteUrl);
        await page.evaluate(() => window.scrollTo(0, 700));
        const popup = await openPopup(context, popupUrl, page);

        await popup.locator("#saveBtn1").click();

        await expect
            .poll(() => readStorage(serviceWorker))
            .toEqual({
                [siteHost]: { zoomFactor: 1, scrollX: 0, scrollY: 0, elements: "" },
            });
        expect(await readPage(page)).toMatchObject({ scrollY: 700 });
    });
});

test.describe("Load", () => {
    test("opening the popup loads the website's stored settings", async ({
        context,
        popupUrl,
        serviceWorker,
        page,
    }) => {
        await writeStorage(serviceWorker, { [siteHost]: stored });
        await page.goto(siteUrl);

        const popup = await openPopup(context, popupUrl, page);

        expect(await readFields(popup)).toEqual(storedFields);
        await expect(popup.locator("#statusLbl")).toHaveText("Saved");
    });

    test("opening the popup ignores the settings of other websites", async ({
        context,
        popupUrl,
        serviceWorker,
        page,
    }) => {
        await writeStorage(serviceWorker, { "other.test": stored, [`www.${siteHost}`]: stored });
        await page.goto(siteUrl);

        const popup = await openPopup(context, popupUrl, page);

        expect(await readFields(popup)).toEqual(defaultFields);
    });

    test("opening the popup does not apply the stored settings to the page", async ({
        context,
        popupUrl,
        serviceWorker,
        page,
    }) => {
        await writeStorage(serviceWorker, { [siteHost]: stored });
        await page.goto(siteUrl);

        const popup = await openPopup(context, popupUrl, page);

        await expect(popup.locator("#zoomTb")).toHaveValue("150");
        expect(await readPage(page)).toEqual({
            scrollX: 0,
            scrollY: 0,
            ad: "block",
            text: "block",
        });
    });

    test("the menu item loads the stored settings again, discarding edits", async ({
        context,
        popupUrl,
        serviceWorker,
        page,
    }) => {
        await writeStorage(serviceWorker, { [siteHost]: stored });
        await page.goto(siteUrl);
        const popup = await openPopup(context, popupUrl, page);
        await fillFields(popup, { zoom: "80", elements: ".text" });
        await expect(popup.locator("#statusLbl")).toHaveText("Changed");

        await openSaveMenuItem(popup, "#loadBtn");

        await expect.poll(() => readFields(popup)).toEqual(storedFields);
        await expect(popup.locator("#statusLbl")).toHaveText("Saved");
    });

    // Older versions stored extra or differently typed fields; shapes from a real export.
    test("loads entries stored by older versions", async ({
        context,
        popupUrl,
        serviceWorker,
        page,
    }) => {
        await writeStorage(serviceWorker, {
            [siteHost]: {
                zoomFactor: 3.9999999999999996,
                scrollX: "12",
                scrollY: 345.6,
                elements: ".ad",
                elementsHidden: true,
            },
        });
        await page.goto(siteUrl);

        const popup = await openPopup(context, popupUrl, page);

        expect(await readFields(popup)).toEqual({
            zoom: "399.99999999999994",
            scrollX: "12",
            scrollY: "345.6",
            elements: ".ad",
        });
        await expect(popup.locator("#statusLbl")).toHaveText("Saved");
    });

    test("ignores a stored entry that lacks a field", async ({
        context,
        popupUrl,
        serviceWorker,
        page,
    }) => {
        await writeStorage(serviceWorker, {
            [siteHost]: { zoomFactor: 1.5, scrollX: 10, scrollY: 300 },
        });
        await page.goto(siteUrl);

        const popup = await openPopup(context, popupUrl, page);

        expect(await readFields(popup)).toEqual(defaultFields);
    });
});

test("Clear removes the website's stored settings and resets the form", async ({
    context,
    popupUrl,
    serviceWorker,
    page,
}) => {
    const other = { zoomFactor: 2, scrollX: 0, scrollY: 0, elements: "" };
    await writeStorage(serviceWorker, { [siteHost]: stored, "other.test": other });
    await page.goto(siteUrl);
    const popup = await openPopup(context, popupUrl, page);

    await openSaveMenuItem(popup, "#clearBtn");

    await expect.poll(() => readStorage(serviceWorker)).toEqual({ "other.test": other });
    expect(await readFields(popup)).toEqual(defaultFields);
    await expect(popup.locator("#statusLbl")).toHaveText("Unsaved");
});

// Known issue "Status badge logic" (CURRENT-STATE.md): pins today's status logic
// until the "dirty" status is reworked.
test.describe("Status badge", () => {
    test("changes to Changed on an edit and back to Saved when the edit is undone", async ({
        context,
        popupUrl,
        serviceWorker,
        page,
    }) => {
        await writeStorage(serviceWorker, { [siteHost]: stored });
        await page.goto(siteUrl);
        const popup = await openPopup(context, popupUrl, page);
        const status = popup.locator("#statusLbl");

        for (const [field, value] of Object.entries(storedFields)) {
            await fillFields(popup, { [field]: `${value}1` });
            await expect(status).toHaveText("Changed");
            await fillFields(popup, { [field]: value });
            await expect(status).toHaveText("Saved");
        }
    });

    test("shows Changed for a website with nothing stored", async ({ context, popupUrl, page }) => {
        await page.goto(siteUrl);

        const popup = await openPopup(context, popupUrl, page);

        // The default selector is null, the empty field "", and the two compare as different.
        await expect(popup.locator("#statusLbl")).toHaveText("Changed");
    });

    test("after Get, compares the form as it was before Get with the page", async ({
        context,
        popupUrl,
        serviceWorker,
        page,
    }) => {
        await writeStorage(serviceWorker, { [siteHost]: stored });
        await page.goto(siteUrl);
        const popup = await openPopup(context, popupUrl, page);
        await fillFields(popup, { scrollY: "700" });
        await popup.locator("#setBtn").click();
        await expect.poll(() => readPage(page)).toMatchObject({ scrollY: 700 });
        await popup.reload();
        await expect(popup.locator("#scrollYTb")).toHaveValue("300");

        await popup.locator("#getBtn").click();

        // The status is updated before the fields: it compares the stored 300 with the page.
        await expect(popup.locator("#scrollYTb")).toHaveValue("700");
        await expect(popup.locator("#statusLbl")).toHaveText("Changed");

        // A second Get compares the form, now 700, with the page: Saved, though 300 is stored.
        await popup.locator("#getBtn").click();
        await expect(popup.locator("#statusLbl")).toHaveText("Saved");
    });

    test("after Set, stays until the next edit, then compares with the values set", async ({
        context,
        popupUrl,
        serviceWorker,
        page,
    }) => {
        await writeStorage(serviceWorker, { [siteHost]: stored });
        await page.goto(siteUrl);
        const popup = await openPopup(context, popupUrl, page);
        const status = popup.locator("#statusLbl");
        await fillFields(popup, { scrollY: "500" });
        await expect(status).toHaveText("Changed");

        await popup.locator("#setBtn").click();
        await expect.poll(() => readPage(page)).toMatchObject({ scrollY: 500 });
        await expect(status).toHaveText("Changed");

        await fillFields(popup, { scrollY: "500" });
        await expect(status).toHaveText("Saved");
    });
});

// Known issue "No input validation" (CURRENT-STATE.md): pins what is stored for unusual input
// until the values are validated. Storage drops a NaN value with its field,
// and loading then ignores the incomplete entry, so the form shows the defaults.
test.describe("Store with unusual input", () => {
    const cases = [
        { fields: { zoom: "abc" }, dropped: "zoomFactor" },
        { fields: { zoom: "" }, dropped: "zoomFactor" },
        { fields: { zoom: "-50" }, stored: { zoomFactor: -0.5 }, shown: { zoom: "-50" } },
        { fields: { zoom: "1,5" }, stored: { zoomFactor: 0.01 }, shown: { zoom: "1" } },
        { fields: { zoom: "150%" }, stored: { zoomFactor: 1.5 }, shown: { zoom: "150" } },
        { fields: { scrollY: "abc" }, dropped: "scrollY" },
        { fields: { scrollY: "-100" }, stored: { scrollY: -100 }, shown: { scrollY: "-100" } },
        { fields: { scrollY: "300px" }, stored: { scrollY: 300 }, shown: { scrollY: "300" } },
    ];

    for (const { fields, stored: storedValues, dropped, shown } of cases) {
        const [field, input] = Object.entries(fields)[0];
        test(`${field} "${input}"`, async ({ context, popupUrl, serviceWorker, page }) => {
            await page.goto(siteUrl);
            const popup = await openPopup(context, popupUrl, page);

            await fillFields(popup, { zoom: "125", scrollY: "50", ...fields });
            await popup.locator("#saveBtn1").click();

            await expect
                .poll(async () => (await readStorage(serviceWorker))[siteHost])
                .toBeTruthy();
            const entry = (await readStorage(serviceWorker))[siteHost];
            if (dropped === undefined) expect(entry).toMatchObject(storedValues);
            else expect(entry).not.toHaveProperty(dropped);
            await popup.reload();
            await expect(popup.locator("#websiteLbl")).not.toHaveValue("");
            expect(await readFields(popup)).toMatchObject(shown ?? defaultFields);
        });
    }
});
