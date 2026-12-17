// ID of the style element that hides the elements on the page.
const hideStyleId = "page-settings-hide-elements";

async function getZoomFromPage(tabId) {
    try {
        return await chrome.tabs.getZoom(tabId);
    } catch (error) {
        console.log(`Error getting zoom: ${error.message}`);
        return 0;
    }
}

async function setZoomForPage(tabId, zoom) {
    try {
        await chrome.tabs.setZoomSettings(tabId, { scope: "per-tab" });
        await chrome.tabs.setZoom(tabId, zoom);
    } catch (error) {
        console.log(`Error setting zoom: ${error.message}`);
    }
}

// Runs a function in the page of the tab and returns its result.
// Throws if the extension may not script the page.
async function runInPage(tabId, func, args = []) {
    const [injection] = await chrome.scripting.executeScript({
        target: { tabId: tabId },
        func: func,
        args: args,
    });
    return injection.result;
}

async function isPageAccessible(tabId) {
    try {
        return await runInPage(tabId, () => true);
    } catch {
        return false;
    }
}

async function getSettingsFromPage(tabId) {
    const settings = await runInPage(tabId, readPageState, [hideStyleId]);
    settings.zoomFactor = await getZoomFromPage(tabId);
    return settings;
}

async function setSettingsToPage(tabId, settings) {
    await setZoomForPage(tabId, settings.zoomFactor);
    await runInPage(tabId, applyPageState, [settings, hideStyleId]);
}

// Injected into the page: self-contained, uses only its arguments.
function readPageState(styleId) {
    const style = document.getElementById(styleId);

    return {
        scrollX: Math.round(
            Math.max(
                document.documentElement?.scrollLeft ?? 0,
                document.body?.scrollLeft ?? 0,
                window.scrollX ?? 0,
            ),
        ),
        scrollY: Math.round(
            Math.max(
                document.documentElement?.scrollTop ?? 0,
                document.body?.scrollTop ?? 0,
                window.scrollY ?? 0,
            ),
        ),
        elements: style?.dataset.selector ?? null,
    };
}

// Injected into the page: self-contained, uses only its arguments.
// Hides the elements with one style rule, which also hides matching elements added later.
function applyPageState(settings, styleId) {
    document.getElementById(styleId)?.remove();

    if (settings.elements !== null && settings.elements !== "") {
        const style = document.createElement("style");
        style.id = styleId;
        style.dataset.selector = settings.elements;
        style.textContent = `${settings.elements} { display: none !important; }`;
        (document.head ?? document.documentElement).append(style);
    }

    document.documentElement.scrollTo(settings.scrollX, settings.scrollY);
    document.body?.scrollTo(settings.scrollX, settings.scrollY);
}
