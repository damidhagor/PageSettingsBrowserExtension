{
    let settings = createDefaultPageSettings();
    let elements = null;
    chrome.runtime.onMessage.addListener(function (request, sender, sendResponse) {
        let result = false;
        const message = request;
        if (isMessage(message)) {
            const topic = message.topic;
            const payload = message.payload;
            if (topic === MessageTopics.GetStatus) {
                result = true;
            }
            else if (topic === MessageTopics.GetPageSettings) {
                result = getCurrentSettings();
            }
            else if (topic === MessageTopics.SetPageSettings && isPageSettings(payload)) {
                applySettings(payload);
                result = true;
            }
            else if (topic === MessageTopics.SetElementsState && isBoolean(payload)) {
                payload ? showElements() : hideElements();
                result = true;
            }
        }
        sendResponse(result);
    });
    function getCurrentSettings() {
        var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k;
        const current = settings !== null && settings !== void 0 ? settings : createDefaultPageSettings();
        current.scrollX = Math.max((_b = (_a = document.documentElement) === null || _a === void 0 ? void 0 : _a.scrollLeft) !== null && _b !== void 0 ? _b : 0, (_d = (_c = document.body) === null || _c === void 0 ? void 0 : _c.scrollLeft) !== null && _d !== void 0 ? _d : 0, (_e = window.scrollX) !== null && _e !== void 0 ? _e : 0);
        current.scrollY = Math.max((_g = (_f = document.documentElement) === null || _f === void 0 ? void 0 : _f.scrollTop) !== null && _g !== void 0 ? _g : 0, (_j = (_h = document.body) === null || _h === void 0 ? void 0 : _h.scrollTop) !== null && _j !== void 0 ? _j : 0, (_k = window.scrollY) !== null && _k !== void 0 ? _k : 0);
        return current;
    }
    function applySettings(pageSettings) {
        settings = pageSettings;
        hideElements();
        document.documentElement.scrollTo(pageSettings.scrollX, pageSettings.scrollY);
        document.body.scrollTo(pageSettings.scrollX, pageSettings.scrollY);
    }
    function showElements() {
        if (elements !== null) {
            elements.forEach(e => e.style.display = "");
        }
    }
    function hideElements() {
        showElements();
        const query = settings.elements;
        console.log("Hide query: " + query);
        elements = null;
        if (query !== null && query !== "") {
            elements = document.querySelectorAll(query);
            elements.forEach(e => e.style.display = "none");
        }
        console.log("Hidden elements: ", elements);
    }
}
