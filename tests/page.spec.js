import { expect, test } from "./extension.js";
import {
    fillFields,
    getZoom,
    openPopup,
    readFields,
    readPage,
    serveSite,
    sitePermissions,
    siteUrl,
} from "./site.js";

test.use({ hostPermissions: sitePermissions });

test.beforeEach(async ({ context }) => {
    await serveSite(context);
});

const hideStyle = "#page-settings-hide-elements";

test.describe("Set", () => {
    test("applies zoom, scroll position and hidden elements to the page", async ({
        context,
        popupUrl,
        page,
    }) => {
        await page.goto(siteUrl);
        const popup = await openPopup(context, popupUrl, page);
        await expect(popup.locator("#websiteLbl")).toHaveValue("example.test");

        await fillFields(popup, { zoom: "150", scrollX: "10", scrollY: "300", elements: ".ad" });
        await popup.locator("#setBtn").click();

        await expect
            .poll(() => readPage(page))
            .toEqual({ scrollX: 10, scrollY: 300, ad: "none", text: "block" });
        expect(await getZoom(popup, page)).toBe(1.5);
        await expect(popup.locator("#blockedMsg")).toBeHidden();
    });

    test("replaces the hidden elements of an earlier Set", async ({ context, popupUrl, page }) => {
        await page.goto(siteUrl);
        const popup = await openPopup(context, popupUrl, page);
        await fillFields(popup, { elements: ".ad" });
        await popup.locator("#setBtn").click();
        await expect.poll(() => readPage(page)).toMatchObject({ ad: "none", text: "block" });

        await fillFields(popup, { elements: ".text" });
        await popup.locator("#setBtn").click();

        await expect.poll(() => readPage(page)).toMatchObject({ ad: "block", text: "none" });
        await expect(page.locator(hideStyle)).toHaveCount(1);
    });

    test("with an empty selector shows the hidden elements again", async ({
        context,
        popupUrl,
        page,
    }) => {
        await page.goto(siteUrl);
        const popup = await openPopup(context, popupUrl, page);
        await fillFields(popup, { elements: ".ad, .text" });
        await popup.locator("#setBtn").click();
        await expect.poll(() => readPage(page)).toMatchObject({ ad: "none", text: "none" });

        await fillFields(popup, { elements: "" });
        await popup.locator("#setBtn").click();

        await expect.poll(() => readPage(page)).toMatchObject({ ad: "block", text: "block" });
        await expect(page.locator(hideStyle)).toHaveCount(0);
    });

    test("also hides matching elements added to the page later", async ({
        context,
        popupUrl,
        page,
    }) => {
        await page.goto(siteUrl);
        const popup = await openPopup(context, popupUrl, page);
        await fillFields(popup, { elements: ".ad" });
        await popup.locator("#setBtn").click();
        await expect.poll(() => readPage(page)).toMatchObject({ ad: "none" });

        const display = await page.evaluate(() => {
            const ad = document.createElement("div");
            ad.className = "ad";
            document.body.append(ad);
            return getComputedStyle(ad).display;
        });

        expect(display).toBe("none");
    });

    test("scrolls a page whose body scrolls instead of the document", async ({
        context,
        popupUrl,
        page,
    }) => {
        await page.goto(`${siteUrl}body-scroll`);
        const popup = await openPopup(context, popupUrl, page);

        await fillFields(popup, { scrollX: "10", scrollY: "300" });
        await popup.locator("#setBtn").click();

        await expect.poll(() => readPage(page)).toMatchObject({ scrollX: 10, scrollY: 300 });
    });

    test("zooms only the tab of the page, not other tabs of the website", async ({
        context,
        popupUrl,
        page,
    }) => {
        const otherPage = await context.newPage();
        await otherPage.goto(`${siteUrl}other`);
        await page.goto(siteUrl);
        const popup = await openPopup(context, popupUrl, page);

        await fillFields(popup, { zoom: "150", scrollY: "300" });
        await popup.locator("#setBtn").click();
        await expect.poll(() => readPage(page)).toMatchObject({ scrollY: 300 });

        expect(await getZoom(popup, page)).toBe(1.5);
        expect(await getZoom(popup, otherPage)).toBe(1);
    });

    // Intended: applied settings are not kept across navigation (CURRENT-STATE.md).
    test("is undone by navigating to another page", async ({ context, popupUrl, page }) => {
        await page.goto(siteUrl);
        const popup = await openPopup(context, popupUrl, page);
        await fillFields(popup, { zoom: "150", scrollY: "300", elements: ".ad" });
        await popup.locator("#setBtn").click();
        await expect.poll(() => readPage(page)).toMatchObject({ scrollY: 300, ad: "none" });

        await page.goto(`${siteUrl}other`);

        expect(await readPage(page)).toEqual({
            scrollX: 0,
            scrollY: 0,
            ad: "block",
            text: "block",
        });
        await expect.poll(() => getZoom(popup, page)).toBe(1);
    });

    // Known issue "Invalid selector" (CURRENT-STATE.md), pinned until selectors are validated.
    test("with an invalid selector hides nothing and shows no error", async ({
        context,
        popupUrl,
        page,
    }) => {
        await page.goto(siteUrl);
        const popup = await openPopup(context, popupUrl, page);

        await fillFields(popup, { scrollY: "300", elements: "div[" });
        await popup.locator("#setBtn").click();

        await expect
            .poll(() => readPage(page))
            .toEqual({ scrollX: 0, scrollY: 300, ad: "block", text: "block" });
        await expect(popup.locator("#elementsQueryTb")).toHaveValue("div[");
        await expect(page.locator(hideStyle)).toHaveCount(1);
    });

    // Known issue "Invalid selector" (CURRENT-STATE.md), pinned until selectors are validated.
    test("with braces in the selector adds other style rules to the page", async ({
        context,
        popupUrl,
        page,
    }) => {
        await page.goto(siteUrl);
        const popup = await openPopup(context, popupUrl, page);

        await fillFields(popup, { elements: "body { background-color: rgb(255, 0, 0) } .ad" });
        await popup.locator("#setBtn").click();

        await expect.poll(() => readPage(page)).toMatchObject({ ad: "none", text: "block" });
        expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(
            "rgb(255, 0, 0)",
        );
    });
});

// Known issue "No input validation" (CURRENT-STATE.md): pins how Set handles unusual input
// until the values are validated. Each case starts on a page at 125 % zoom, scrolled to 40/500,
// then sets the input and hides ".ad", whose hiding shows that the page was changed.
test.describe("Set with unusual input", () => {
    const end = "end of the page";
    const zoomCases = [
        { input: "0", zoom: 1, note: "0 resets to the default zoom" },
        { input: "-50", zoom: 1, note: "negative resets to the default zoom" },
        { input: "", zoom: 1.25, note: "empty is rejected, the zoom stays" },
        { input: "abc", zoom: 1.25, note: "text is rejected, the zoom stays" },
        { input: "10", zoom: 0.1, note: "below the browser's minimum of 25 %" },
        { input: "1000", zoom: 10, note: "above the browser's maximum of 500 %" },
        { input: "1,5", zoom: 0.01, note: "a decimal comma ends the number" },
        { input: "150%", zoom: 1.5, note: "trailing text is ignored" },
        { input: " 150 ", zoom: 1.5, note: "spaces are ignored" },
        { input: "1e2", zoom: 1, note: "exponent notation is read" },
    ];
    const scrollCases = [
        { field: "scrollY", input: "-100", scroll: 0, note: "negative scrolls to 0" },
        { field: "scrollY", input: "", scroll: 0, note: "empty scrolls to 0" },
        { field: "scrollY", input: "abc", scroll: 0, note: "text scrolls to 0" },
        { field: "scrollY", input: "99999", scroll: end, note: "beyond the page stops at its end" },
        {
            field: "scrollY",
            input: "12.7",
            scroll: 13,
            note: "decimals are passed on, the browser rounds",
        },
        { field: "scrollY", input: "1e3", scroll: 1000, note: "exponent notation is read" },
        { field: "scrollY", input: "300px", scroll: 300, note: "trailing text is ignored" },
        { field: "scrollX", input: "-100", scroll: 0, note: "negative scrolls to 0" },
        { field: "scrollX", input: "abc", scroll: 0, note: "text scrolls to 0" },
    ];

    async function setFrom125Percent(context, popupUrl, page, fields) {
        await page.goto(siteUrl);
        const popup = await openPopup(context, popupUrl, page);
        await fillFields(popup, { zoom: "125", scrollX: "40", scrollY: "500", elements: "" });
        await popup.locator("#setBtn").click();
        await expect.poll(() => readPage(page)).toMatchObject({ scrollX: 40, scrollY: 500 });

        await fillFields(popup, {
            zoom: "100",
            scrollX: "0",
            scrollY: "0",
            elements: ".ad",
            ...fields,
        });
        await popup.locator("#setBtn").click();
        await expect.poll(() => readPage(page)).toMatchObject({ ad: "none" });
        return popup;
    }

    for (const { input, zoom, note } of zoomCases) {
        test(`zoom "${input}": ${note}`, async ({ context, popupUrl, page }) => {
            const popup = await setFrom125Percent(context, popupUrl, page, { zoom: input });

            expect(await getZoom(popup, page)).toBeCloseTo(zoom, 10);
        });
    }

    for (const { field, input, scroll, note } of scrollCases) {
        test(`${field} "${input}": ${note}`, async ({ context, popupUrl, page }) => {
            await setFrom125Percent(context, popupUrl, page, { [field]: input });

            const expected =
                scroll === end
                    ? await page.evaluate((axis) => {
                          const root = document.scrollingElement;
                          return axis === "scrollY"
                              ? root.scrollHeight - root.clientHeight
                              : root.scrollWidth - root.clientWidth;
                      }, field)
                    : scroll;
            const actual = await page.evaluate(
                (axis) =>
                    document.scrollingElement[axis === "scrollY" ? "scrollTop" : "scrollLeft"],
                field,
            );
            expect(actual).toBeCloseTo(expected, 1);
        });
    }
});

test.describe("Get", () => {
    test("reads zoom, scroll position and hidden elements from the page", async ({
        context,
        popupUrl,
        page,
    }) => {
        await page.goto(siteUrl);
        const popup = await openPopup(context, popupUrl, page);
        await fillFields(popup, { zoom: "125", scrollY: "200", elements: ".ad, .text" });
        await popup.locator("#setBtn").click();
        await expect.poll(() => readPage(page)).toMatchObject({ scrollY: 200, text: "none" });

        await page.evaluate(() => window.scrollTo(20, 400));
        await popup.reload();
        await expect(popup.locator("#websiteLbl")).not.toHaveValue("");
        await expect(popup.locator("#zoomTb")).toHaveValue("100");
        await popup.locator("#getBtn").click();

        await expect
            .poll(() => readFields(popup))
            .toEqual({ zoom: "125", scrollX: "20", scrollY: "400", elements: ".ad, .text" });
    });

    test("reads an empty selector from a page without hidden elements", async ({
        context,
        popupUrl,
        page,
    }) => {
        await page.goto(siteUrl);
        await page.evaluate(() => window.scrollTo(30, 60));
        const popup = await openPopup(context, popupUrl, page);
        await fillFields(popup, { zoom: "150", scrollX: "1", scrollY: "2", elements: ".ad" });

        await popup.locator("#getBtn").click();

        await expect
            .poll(() => readFields(popup))
            .toEqual({ zoom: "100", scrollX: "30", scrollY: "60", elements: "" });
    });

    test("reads the scroll position of a page whose body scrolls", async ({
        context,
        popupUrl,
        page,
    }) => {
        await page.goto(`${siteUrl}body-scroll`);
        await page.evaluate(() => document.body.scrollTo(20, 400));
        const popup = await openPopup(context, popupUrl, page);

        await popup.locator("#getBtn").click();

        await expect.poll(() => readFields(popup)).toMatchObject({ scrollX: "20", scrollY: "400" });
    });
});

test("Reset restores the page and the popup to the defaults", async ({
    context,
    popupUrl,
    page,
}) => {
    await page.goto(siteUrl);
    const popup = await openPopup(context, popupUrl, page);
    await fillFields(popup, { zoom: "150", scrollX: "10", scrollY: "300", elements: ".ad" });
    await popup.locator("#setBtn").click();
    await expect.poll(() => readPage(page)).toMatchObject({ scrollY: 300, ad: "none" });

    await popup.locator("#resetBtn").click();

    await expect
        .poll(() => readPage(page))
        .toEqual({ scrollX: 0, scrollY: 0, ad: "block", text: "block" });
    await expect(page.locator(hideStyle)).toHaveCount(0);
    expect(await getZoom(popup, page)).toBe(1);
    expect(await readFields(popup)).toEqual({
        zoom: "100",
        scrollX: "0",
        scrollY: "0",
        elements: "",
    });
});
