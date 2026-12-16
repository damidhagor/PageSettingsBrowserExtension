{
    const SettingsStatus = {
        Unsaved: 0,
        Saved: 1,
        Changed: 2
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

    document.addEventListener("DOMContentLoaded", async () => {
        websiteTb = document.querySelector("#websiteLbl");
        statusLbl = document.querySelector("#statusLbl");
        (zoomTb = document.querySelector("#zoomTb"))?.addEventListener("input", tb_input);
        (scrollXTb = document.querySelector("#scrollXTb"))?.addEventListener("input", tb_input);
        (scrollYTb = document.querySelector("#scrollYTb"))?.addEventListener("input", tb_input);
        (elementsQueryTb = document.querySelector("#elementsQueryTb"))?.addEventListener("input", tb_input);
        (loadBtn = document.querySelector("#loadBtn"))?.addEventListener("click", loadBtn_click);
        (saveBtn1 = document.querySelector("#saveBtn1"))?.addEventListener("click", saveBtn_click);
        (saveBtn2 = document.querySelector("#saveBtn2"))?.addEventListener("click", saveBtn_click);
        (clearBtn = document.querySelector("#clearBtn"))?.addEventListener("click", clearBtn_click);
        (getBtn = document.querySelector("#getBtn"))?.addEventListener("click", getBtn_click);
        (setBtn = document.querySelector("#setBtn"))?.addEventListener("click", setBtn_click);
        (resetBtn = document.querySelector("#resetBtn"))?.addEventListener("click", resetBtn_click);
        (backupBtn1 = document.querySelector("#backupBtn1"))?.addEventListener("click", backupBtn_click);
        (backupBtn2 = document.querySelector("#backupBtn2"))?.addEventListener("click", backupBtn_click);
        (restoreBtn = document.querySelector("#restoreBtn"))?.addEventListener("click", restoreBtn_click);
        (restoreInput = document.querySelector("#restoreInput"))?.addEventListener("change", restoreInput_change);

        chrome.runtime.onMessage.addListener(async (request, sender, sendResponse) => {
            let result = false;

            const message = request;
            if (isMessage(message)) {
                const topic = message.topic;
                const payload = message.payload;

                if (topic === MessageTopics.GetSettingsFromPage) {
                    getFromPage();
                    result = true;
                } else if (topic === MessageTopics.SetSettingsToPage) {
                    setToPage();
                    result = true;
                }
            }

            sendResponse(result);
        });

        await loadSettings();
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
            let file = restoreInput.files[0];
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
            settings = await getSettingsFromPage(activeTabId);
            setSettingsToUI();
        }
    }

    async function setToPage() {
        getSettingsFromUI();

        const activeTabId = await getActiveTabId();
        if (activeTabId !== null)
            await setSettingsToPage(activeTabId, settings);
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
        zoomTb.value = isNaN(settings.zoomFactor) || settings.zoomFactor === null ? "-" : String(settings.zoomFactor * 100);
        scrollXTb.value = isNaN(settings.scrollX) || settings.scrollX == null ? "-" : String(settings.scrollX);
        scrollYTb.value = isNaN(settings.scrollY) || settings.scrollY == null ? "-" : String(settings.scrollY);
        elementsQueryTb.value = settings.elements ?? "";
        saveBtn1.disabled = !isHostnameValid(activeTabInfo?.host);
        saveBtn2.disabled = !isHostnameValid(activeTabInfo?.host);
    }

    function updateStatusLbl() {
        const saved = settingsStatus === SettingsStatus.Saved || settingsStatus === SettingsStatus.Changed;
        const zoom = parseFloat(zoomTb.value);
        const scrollX = parseFloat(scrollXTb.value);
        const scrollY = parseFloat(scrollYTb.value);
        const query = elementsQueryTb.value;

        let changed = false;
        if (zoom / 100 != settings.zoomFactor
            || scrollX != settings.scrollX
            || scrollY != settings.scrollY
            || query != settings.elements)
            changed = true;

        if (saved && changed)
            settingsStatus = SettingsStatus.Changed;
        else if (saved && !changed)
            settingsStatus = SettingsStatus.Saved;
        else
            settingsStatus = SettingsStatus.Unsaved

        statusLbl.classList.remove("text-bg-danger", "text-bg-success", "text-bg-warning");

        if (settingsStatus == SettingsStatus.Unsaved) {
            statusLbl.classList.add("text-bg-danger");
            statusLbl.innerText = "Unsaved";
        }
        else if (settingsStatus == SettingsStatus.Saved) {
            statusLbl.classList.add("text-bg-success");
            statusLbl.innerText = "Saved";
        }
        else if (settingsStatus == SettingsStatus.Changed) {
            statusLbl.classList.add("text-bg-warning");
            statusLbl.innerText = "Changed";
        }
        else {
            statusLbl.innerText = "";
        }
    }
}
