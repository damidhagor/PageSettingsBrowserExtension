function isPageSettings(obj) {
    return "zoomFactor" in obj && "scrollX" in obj && "scrollY" in obj && "elements" in obj;
}

function isVersionedPageSettings(obj) {
    return "version" in obj && "settings" in obj;
}

async function exportSettingsToFile() {
    const settings = await loadAllSettingsFromStorage();

    const serialized = serializeSettings(settings);
    await downloadSerializedSettings("exported-page-settings.json", serialized);
}

function importSettingsFromFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = (e) => {
            if (
                e !== null &&
                e.target !== null &&
                e.target.result !== null &&
                typeof e.target.result === "string"
            ) {
                const settings = deserializeSettings(e.target.result);

                if (settings !== null) saveAllSettingsToStorage(settings);
                else reject();

                resolve();
            } else {
                reject();
            }
        };

        reader.onerror = reject;

        reader.readAsText(file);
    });
}

async function downloadSerializedSettings(filename, settings) {
    const settingsFile = new File([settings], filename, { type: "text/plain" });
    const url = window.URL.createObjectURL(settingsFile);

    await chrome.tabs.create({ url: url });
}

function serializeSettings(settings) {
    return serializeSettingsV1(settings);
}

function serializeSettingsV1(settings) {
    const versionedSettings = {
        version: "1",
        settings: settings,
    };

    return JSON.stringify(versionedSettings, null, 4);
}

function deserializeSettings(serializedSettings) {
    const versionedSettings = JSON.parse(serializedSettings);

    if (isVersionedPageSettings(versionedSettings)) {
        // Loose comparison kept from the port: imported files are not validated.
        // biome-ignore lint/suspicious/noDoubleEquals: see above
        if (versionedSettings.version == "1") return deserializeSettingsV1(versionedSettings);
    }

    return null;
}

function deserializeSettingsV1(settings) {
    return settings.settings;
}

function createDefaultPageSettings() {
    return { zoomFactor: 1.0, scrollX: 0.0, scrollY: 0.0, elements: null };
}
