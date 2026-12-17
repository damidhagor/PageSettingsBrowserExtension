importScripts("functions/tabs.js");
importScripts("functions/storage.js");
importScripts("functions/settings.js");
importScripts("functions/page.js");

chrome.commands.onCommand.addListener(async (command) => {
    console.log(`Command received: ${command}`);

    if (command === "load-apply") {
        const tabInfo = await getActiveTabInfo();
        if (tabInfo !== null && tabInfo.id !== null && tabInfo.host !== null) {
            const settings = await loadSettingsFromStorage(tabInfo.host);
            try {
                await setSettingsToPage(tabInfo.id, settings);
            } catch (error) {
                console.log(`Error applying settings: ${error}`);
            }
        }
    }
});
