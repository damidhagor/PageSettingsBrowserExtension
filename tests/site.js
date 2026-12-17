import { expect } from "./extension.js";

// Test website served by the tests themselves, no network involved.
export const siteHost = "example.test";
export const siteUrl = `http://${siteHost}/`;
export const sitePermissions = [`${siteUrl}*`];

// Elements the tests hide, on a page larger than the window, so it can scroll both ways.
const content = `<div class="ad">Ad</div>
<p class="text">Text</p>`;

const pages = {
    // The document scrolls, as on most websites.
    "/": `<!doctype html>
<title>Test page</title>
<body style="width: 5000px; height: 5000px">${content}</body>`,
    "/other": `<!doctype html>
<title>Other test page</title>
<body style="width: 5000px; height: 5000px">${content}</body>`,
    // The body scrolls instead of the document.
    "/body-scroll": `<!doctype html>
<title>Body scroll test page</title>
<style>
    html { height: 100%; overflow: hidden; }
    body { height: 100%; margin: 0; overflow: auto; }
</style>
<body><div style="width: 5000px; height: 5000px">${content}</div></body>`,
};

export async function serveSite(context) {
    await context.route(`${siteUrl}**`, (route) => {
        const body = pages[new URL(route.request().url()).pathname];
        return body === undefined
            ? route.fulfill({ status: 404 })
            : route.fulfill({ contentType: "text/html", body: body });
    });
}

// Opens the popup in a background tab, so the active tab stays the one of the page,
// as with the real popup, and waits until the popup has filled in its fields.
export async function openPopup(context, popupUrl, page) {
    const popup = await context.newPage();
    await page.bringToFront();
    await popup.goto(popupUrl);
    await expect(popup.locator("#websiteLbl")).not.toHaveValue("");
    return popup;
}

// Fills in the popup's fields; values left out stay as they are.
export async function fillFields(popup, { zoom, scrollX, scrollY, elements }) {
    const fields = {
        zoomTb: zoom,
        scrollXTb: scrollX,
        scrollYTb: scrollY,
        elementsQueryTb: elements,
    };
    for (const [id, value] of Object.entries(fields)) {
        if (value !== undefined) await popup.locator(`#${id}`).fill(value);
    }
}

export async function readFields(popup) {
    return {
        zoom: await popup.locator("#zoomTb").inputValue(),
        scrollX: await popup.locator("#scrollXTb").inputValue(),
        scrollY: await popup.locator("#scrollYTb").inputValue(),
        elements: await popup.locator("#elementsQueryTb").inputValue(),
    };
}

// The page's scroll position and whether the test elements are shown.
export async function readPage(page) {
    return page.evaluate(() => {
        const scroller =
            getComputedStyle(document.body).overflowY === "auto"
                ? document.body
                : document.scrollingElement;
        return {
            // Rounded like the extension does: at other zoom levels positions can be fractional.
            scrollX: Math.round(scroller.scrollLeft),
            scrollY: Math.round(scroller.scrollTop),
            ad: getComputedStyle(document.querySelector(".ad")).display,
            text: getComputedStyle(document.querySelector(".text")).display,
        };
    });
}

// Zoom factor of the tab showing the page; works from the popup or the service worker.
export async function getZoom(extensionPage, page) {
    return extensionPage.evaluate(async (url) => {
        const [tab] = await chrome.tabs.query({ url: url });
        return chrome.tabs.getZoom(tab.id);
    }, page.url());
}
