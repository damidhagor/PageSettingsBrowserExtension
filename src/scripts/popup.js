{
    const SettingsStatus = {
        Unsaved: 0,
        Saved: 1,
        Changed: 2,
    };

    let activeTabInfo = null;
    let settings = createDefaultPageSettings();
    let settingsStatus = SettingsStatus.Unsaved;

    let websiteTb;
    let zoomTb;
    let scrollXTb;
    let scrollYTb;
    let elementsQueryTb;
    let statusLbl;
    let loadBtn;
    let saveBtn1;
    let saveBtn2;
    let clearBtn;
    let getBtn;
    let setBtn;
    let resetBtn;
    let backupBtn1;
    let backupBtn2;
    let restoreBtn;
    let restoreInput;
    let blockedMsg;
    let pageBlocked = false;

    document.addEventListener("DOMContentLoaded", async () => {
        websiteTb = document.querySelector("#websiteLbl");
        statusLbl = document.querySelector("#statusLbl");
        zoomTb = document.querySelector("#zoomTb");
        zoomTb?.addEventListener("input", tb_input);
        scrollXTb = document.querySelector("#scrollXTb");
        scrollXTb?.addEventListener("input", tb_input);
        scrollYTb = document.querySelector("#scrollYTb");
        scrollYTb?.addEventListener("input", tb_input);
        elementsQueryTb = document.querySelector("#elementsQueryTb");
        elementsQueryTb?.addEventListener("input", tb_input);
        loadBtn = document.querySelector("#loadBtn");
        loadBtn?.addEventListener("click", loadBtn_click);
        saveBtn1 = document.querySelector("#saveBtn1");
        saveBtn1?.addEventListener("click", saveBtn_click);
        saveBtn2 = document.querySelector("#saveBtn2");
        saveBtn2?.addEventListener("click", saveBtn_click);
        clearBtn = document.querySelector("#clearBtn");
        clearBtn?.addEventListener("click", clearBtn_click);
        getBtn = document.querySelector("#getBtn");
        getBtn?.addEventListener("click", getBtn_click);
        setBtn = document.querySelector("#setBtn");
        setBtn?.addEventListener("click", setBtn_click);
        resetBtn = document.querySelector("#resetBtn");
        resetBtn?.addEventListener("click", resetBtn_click);
        backupBtn1 = document.querySelector("#backupBtn1");
        backupBtn1?.addEventListener("click", backupBtn_click);
        backupBtn2 = document.querySelector("#backupBtn2");
        backupBtn2?.addEventListener("click", backupBtn_click);
        restoreBtn = document.querySelector("#restoreBtn");
        restoreBtn?.addEventListener("click", restoreBtn_click);
        restoreInput = document.querySelector("#restoreInput");
        restoreInput?.addEventListener("change", restoreInput_change);
        blockedMsg = document.querySelector("#blockedMsg");

        await loadSettings();

        if (activeTabInfo === null || !(await isPageAccessible(activeTabInfo.id))) {
            showPageBlocked();
        }
    });

    // #region Eventhandlers
    function tb_input() {
        updateStatusLbl();
    }

    function loadBtn_click() {
        loadSettings();
    }

    function saveBtn_click() {
        getSettingsFromUI();
        saveSettings();
    }

    function clearBtn_click() {
        clearSettings();
    }

    function getBtn_click() {
        getFromPage();
    }

    function setBtn_click() {
        setToPage();
    }

    function resetBtn_click() {
        resetPage();
    }

    function backupBtn_click() {
        exportSettingsToFile();
    }

    function restoreBtn_click() {
        restoreInput.click();
    }

    function restoreInput_change() {
        importSettings();
    }
    // #endregion

    async function loadSettings() {
        activeTabInfo = await getActiveTabInfo();
        if (activeTabInfo !== null && activeTabInfo.host !== null) {
            settings = await loadSettingsFromStorage(activeTabInfo.host);
            settingsStatus = SettingsStatus.Saved;
        } else {
            settings = createDefaultPageSettings();
            settingsStatus = SettingsStatus.Unsaved;
        }

        setSettingsToUI();
        updateStatusLbl();
    }

    function saveSettings() {
        const hostname = activeTabInfo?.host;

        if (isHostnameValid(hostname) && isString(hostname)) {
            saveSettingsToStorage(hostname, settings);
            settingsStatus = SettingsStatus.Saved;
            setSettingsToUI();
        }
    }

    function clearSettings() {
        const hostname = activeTabInfo?.host;

        if (isHostnameValid(hostname) && isString(hostname)) {
            clearSettingsFromStorage(hostname);
            settingsStatus = SettingsStatus.Unsaved;
            resetSettings();
        }
    }

    async function importSettings() {
        if (restoreInput.files !== null && restoreInput.files.length > 0) {
            const file = restoreInput.files[0];
            try {
                await importSettingsFromFile(file);
                alert("Settings have been successfully imported.");
            } catch {
                console.error(`Error importing settings.`);
            }
        }
    }

    async function getFromPage() {
        const activeTabId = await getActiveTabId();
        if (activeTabId !== null) {
            try {
                settings = await getSettingsFromPage(activeTabId);
            } catch (error) {
                console.log(`Error getting settings: ${error}`);
                settings = createDefaultPageSettings();
            }
            setSettingsToUI();
        }
    }

    async function setToPage() {
        getSettingsFromUI();

        const activeTabId = await getActiveTabId();
        if (activeTabId !== null) {
            try {
                await setSettingsToPage(activeTabId, settings);
            } catch (error) {
                console.log(`Error setting settings: ${error}`);
            }
        }
    }

    // The page cannot be scripted (browser pages, the extension stores):
    // only the backup actions stay usable.
    function showPageBlocked() {
        pageBlocked = true;
        blockedMsg.hidden = false;

        for (const control of [zoomTb, scrollXTb, scrollYTb, elementsQueryTb]) {
            control.disabled = true;
        }
        for (const button of document.querySelectorAll(".actions > button, #saveGroup button")) {
            button.disabled = true;
        }

        statusLbl.classList.remove("unsaved", "saved", "changed");
        statusLbl.textContent = "";
    }

    async function resetPage() {
        resetSettings();
        await setToPage();
    }

    function resetSettings() {
        settings = createDefaultPageSettings();
        setSettingsToUI();
    }

    function getSettingsFromUI() {
        settings.zoomFactor = parseFloat(zoomTb.value) / 100;
        settings.scrollX = parseFloat(scrollXTb.value);
        settings.scrollY = parseFloat(scrollYTb.value);
        settings.elements = elementsQueryTb.value;
    }

    function setSettingsToUI() {
        updateStatusLbl();
        websiteTb.value = activeTabInfo?.host ?? "unknown";
        zoomTb.value =
            Number.isNaN(Number(settings.zoomFactor)) || settings.zoomFactor === null
                ? "-"
                : String(settings.zoomFactor * 100);
        scrollXTb.value =
            Number.isNaN(Number(settings.scrollX)) || settings.scrollX == null
                ? "-"
                : String(settings.scrollX);
        scrollYTb.value =
            Number.isNaN(Number(settings.scrollY)) || settings.scrollY == null
                ? "-"
                : String(settings.scrollY);
        elementsQueryTb.value = settings.elements ?? "";
        saveBtn1.disabled = pageBlocked || !isHostnameValid(activeTabInfo?.host);
        saveBtn2.disabled = pageBlocked || !isHostnameValid(activeTabInfo?.host);
    }

    function updateStatusLbl() {
        const saved =
            settingsStatus === SettingsStatus.Saved || settingsStatus === SettingsStatus.Changed;
        const zoom = parseFloat(zoomTb.value);
        const scrollX = parseFloat(scrollXTb.value);
        const scrollY = parseFloat(scrollYTb.value);
        const query = elementsQueryTb.value;

        // Loose comparisons kept from the port: stored or imported settings are not validated
        // and may hold other types.
        let changed = false;
        if (
            // biome-ignore lint/suspicious/noDoubleEquals: see above
            zoom / 100 != settings.zoomFactor ||
            // biome-ignore lint/suspicious/noDoubleEquals: see above
            scrollX != settings.scrollX ||
            // biome-ignore lint/suspicious/noDoubleEquals: see above
            scrollY != settings.scrollY ||
            // biome-ignore lint/suspicious/noDoubleEquals: see above
            query != settings.elements
        )
            changed = true;

        if (saved && changed) settingsStatus = SettingsStatus.Changed;
        else if (saved && !changed) settingsStatus = SettingsStatus.Saved;
        else settingsStatus = SettingsStatus.Unsaved;

        statusLbl.classList.remove("unsaved", "saved", "changed");

        if (settingsStatus === SettingsStatus.Unsaved) {
            statusLbl.classList.add("unsaved");
            statusLbl.textContent = "Unsaved";
        } else if (settingsStatus === SettingsStatus.Saved) {
            statusLbl.classList.add("saved");
            statusLbl.textContent = "Saved";
        } else if (settingsStatus === SettingsStatus.Changed) {
            statusLbl.classList.add("changed");
            statusLbl.textContent = "Changed";
        } else {
            statusLbl.textContent = "";
        }
    }
}
