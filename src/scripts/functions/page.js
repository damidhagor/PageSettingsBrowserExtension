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

async function getSettingsFromPage(tabId) {
    try {
        const settings =
            (await sendTabMessage(tabId, {
                topic: MessageTopics.GetPageSettings,
                payload: null,
            })) ?? createDefaultPageSettings();
        settings.zoomFactor = await getZoomFromPage(tabId);
        return settings;
    } catch (error) {
        console.log(`Error getting settings: ${error}`);
        return createDefaultPageSettings();
    }
}

async function setSettingsToPage(tabId, settings) {
    try {
        await setZoomForPage(tabId, settings.zoomFactor);
        await sendTabMessage(tabId, { topic: MessageTopics.SetPageSettings, payload: settings });
    } catch (error) {
        console.log(`Error setting settings: ${error}`);
    }
}

async function setElementsStateToPage(tabId, state) {
    try {
        await sendTabMessage(tabId, { topic: MessageTopics.SetElementsState, payload: state });
    } catch (error) {
        console.log(`Error setting elements state: ${error.message}`);
    }
}
