var MessageTopics = {
    // Messages to Content
    GetStatus: 0,
    SetElementsState: 1,
    GetPageSettings: 2,
    SetPageSettings: 3,
    // Messages to Popup
    GetSettingsFromPage: 4,
    SetSettingsToPage: 5,
};

function isMessage(obj) {
    return "topic" in obj && "payload" in obj;
}

function sendTabMessage(tabId, message) {
    return new Promise((resolve, reject) => {
        chrome.tabs.sendMessage(tabId, message, (response) => {
            if (chrome.runtime.lastError) {
                console.warn(`Error sending message to tab: ${chrome.runtime.lastError.message}`);
            }
            console.log(`Response: ${response}`);
            response ? resolve(response) : reject();
        });
    });
}

function sendRuntimeMessage(message) {
    return new Promise((resolve, reject) => {
        chrome.runtime.sendMessage(message, (response) => {
            if (chrome.runtime.lastError) {
                console.error(
                    `Error sending message to runtime: ${chrome.runtime.lastError.message}`,
                );
            }

            response ? resolve(response) : reject();
        });
    });
}
