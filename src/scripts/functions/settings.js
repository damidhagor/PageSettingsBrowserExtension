function isPageSettings(obj) {
    return "zoomFactor" in obj
        && "scrollX" in obj
        && "scrollY" in obj
        && "elements" in obj;
}

function isVersionedPageSettings(obj) {
    return "version" in obj
        && "settings" in obj;
}


async function exportSettingsToFile() {
    let settings = await loadAllSettingsFromStorage();

    let serialized = serializeSettings(settings);
    await downloadSerializedSettings("exported-page-settings.json", serialized);
}

function importSettingsFromFile(file) {
    return new Promise((resolve, reject) => {
        let reader = new FileReader();

        reader.onload = function (e) {
            if (e !== null && e.target !== null && e.target.result !== null && typeof e.target.result === "string") {
                let settings = deserializeSettings(e.target.result);

                if (settings !== null)
                    saveAllSettingsToStorage(settings);
                else
                    reject();

                resolve();
            }
            else {
                reject();
            }
        };

        reader.onerror = reject;

        reader.readAsText(file);
    });
}

async function downloadSerializedSettings(filename, settings) {
    let settingsFile = new File([settings], filename, { type: "text/plain" });
    let url = window.URL.createObjectURL(settingsFile);

    await chrome.tabs.create({ url: url });
}

function serializeSettings(settings) {
    return serializeSettingsV1(settings);
}

function serializeSettingsV1(settings) {
    let versionedSettings = {
        version: "1",
        settings: settings
    };

    return JSON.stringify(versionedSettings, null, 4);
}

function deserializeSettings(serializedSettings) {
    let versionedSettings = JSON.parse(serializedSettings);

    if (isVersionedPageSettings(versionedSettings)) {
        if (versionedSettings.version == "1")
            return deserializeSettingsV1(versionedSettings);
    }

    return null;
}

function deserializeSettingsV1(settings) {
    return settings.settings;
}

function createDefaultPageSettings() {
    return { zoomFactor: 1.0, scrollX: 0.0, scrollY: 0.0, elements: null };
};
