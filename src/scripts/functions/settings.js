function isPageSettings(obj) {
    return "zoomFactor" in obj && "scrollX" in obj && "scrollY" in obj && "elements" in obj;
}

function isVersionedPageSettings(obj) {
    return "version" in obj && "settings" in obj;
}

async function exportSettingsToFile() {
    const settings = await loadAllSettingsFromStorage();

    const serialized = serializeSettings(settings);
    const filename = `page-settings-export-${createTimestamp(new Date())}.json`;
    downloadSerializedSettings(filename, serialized);
}

// Local time as YYYY-MM-DD-HHmmss, usable in file names.
function createTimestamp(date) {
    const pad = (value) => String(value).padStart(2, "0");
    const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    const time = `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
    return `${day}-${time}`;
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

function downloadSerializedSettings(filename, settings) {
    const url = URL.createObjectURL(new Blob([settings], { type: "application/json" }));

    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();

    setTimeout(() => URL.revokeObjectURL(url));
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
