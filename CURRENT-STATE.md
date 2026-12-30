# Current state

> **Temporary document** for the overhaul.
> It describes the repository as it was when work resumed on 2026-12-16
> (last commit before that: `a852432`, 2026-01-06, "Update packages")
> and tracks the state until the overhaul is finished.
>
> Keep it up to date while working:
> when a change fixes a known issue, remove that issue from the list;
> when it changes the technology, manifest or behaviour, update the matching section.
> Once the overhaul is done, move what is still relevant into `README.md` and `AGENTS.md`
> and delete this file together with `BACKLOG.md`.

## Purpose

A popup that reads, applies, stores and restores per-website page settings:
the zoom level, the scroll position and a CSS selector for elements to hide
(for example annoying overlays).
Settings are stored per hostname and can be exported to and imported from a JSON file.
A keyboard command loads the stored settings of the active tab's website and applies them.

The extension was built for watching videos on several websites without fullscreen,
and this is still its main goal:
one keyboard command zooms and scrolls the page so the video is as big as the window allows.
Hiding elements removes what changes from one video to the next around the video,
such as wrapped titles, tag lists, floating headers or cookie banners,
which would otherwise end up on top of the zoomed and scrolled video.

The typical flow: on a website visited regularly, with the page already loaded,
the user zooms (Ctrl+/-) and scrolls (mouse wheel) by hand until the page looks right,
then opens the popup, reads the state with Get and stores it.
The popup's fields are mostly for fine-tuning, not for entering the settings from scratch.

This use case explains the current behaviour, which is intended:

- Settings are applied only on purpose (Set or the keyboard command), never automatically.
- Applied settings are not kept across navigation (`per-tab` zoom, reset by navigating).
- Incognito windows use the same stored settings as normal windows.

## History

| Date | Milestone |
| --- | --- |
| 2020-09 | Initial project |
| 2020-11 | First working version |
| 2020-12 | Moved to jQuery, new design |
| 2021-04 | Hiding elements, hotkeys |
| 2021-05 | Import and export of all settings |
| 2021-07 | Fixes for active tab recognition and zoom affecting same-origin tabs |
| 2021-10 | Ported to TypeScript |
| 2024-01 | Single icon for light/dark, popup redesign with Bootstrap 5.3.2 and Bootstrap Icons, dark theme |
| 2024-02 | Save and backup buttons as split buttons |
| 2026-01 | Scroll position read and applied on both `documentElement` and `body` |
| 2026-12 | Overhaul started: repository renamed to `PageSettingsBrowserExtension`, GitHub settings aligned with the sibling extension, ported from TypeScript to plain JavaScript in `src/` without behaviour changes |

## Technology

| Item | Value |
| --- | --- |
| Manifest | V3, version `1.0.0` (the first public version), name "Page Settings" |
| Language | JavaScript as classic scripts sharing globals (no ES modules), loaded directly by the browser; no type checking |
| UI | own CSS in `src/popup.css` with the look of Bootstrap 5.3, following the browser's light or dark theme; menus with the Popover API and CSS anchor positioning; inline SVG icons from Bootstrap Icons |
| Build | none; `src/` is the extension root |
| Dependencies | none at runtime; dev tooling via npm in Docker (see `AGENTS.md`) |
| Lint / format | Biome (npm, run in Docker), see `AGENTS.md` |
| Tests | Playwright (npm, run in Docker), see `AGENTS.md`; tests of opening the popup, the export, and Set, Get and Reset on test pages (`tests/page.spec.js`), storing, loading, clearing and the status badge (`tests/storage.spec.js`), the blocked view (`tests/blocked.spec.js`), the keyboard command (`tests/command.spec.js`) |
| CI | GitHub Actions (`.github/workflows/ci.yml`): lint and tests on pull requests and pushes to `master` |
| Dependency updates | Dependabot (`.github/dependabot.yml`), monthly; not active before the final merge |
| Localization | none, English only, texts hard-coded in HTML and JS |
| Releases | "Release" workflow (`.github/workflows/release.yml`), not used yet: it runs only from `master` |
| Store listing | none (never published) |

## Repository

- `src/` is the extension root: `manifest.json`, `popup.html`, `popup.css`, `images/`,
  and `scripts/` with `background.js` and `popup.js`
  and the shared helpers in `scripts/functions/`.
- GitHub repository `damidhagor/PageSettingsBrowserExtension`
  (renamed from `RemoveDOMElementsBrowserExtension` and `PageSettingsChromeExtension`,
  which redirect).
  Its settings match the sibling extension's: squash merge only, Dependabot alerts and
  security updates, secret scanning with push protection, read-only workflow token,
  Actions pinned by SHA, and a "Default" ruleset on `master`
  (pull requests only, no deletion or force push, "Lint and test" required and up to date).
- The draft pull request #1 from `modernization` into `master` collects the overhaul,
  so CI runs on every push.
- `AGENTS.md` holds the rules for agents, the overhaul process and the tooling.
- `.editorconfig` and `.gitattributes` are taken over from the sibling extension:
  LF line endings for all text files, UTF-8, 4 spaces (2 for JSON and YAML),
  lines up to 100 characters.
- `Dockerfile`, `package.json`, `biome.json`, `tests/` and `.github/workflows/ci.yml`
  set up Biome, Playwright and CI as in the sibling extension.
- `.github/dependabot.yml` is the sibling's Dependabot configuration;
  Dependabot reads it from `master` only, so its version updates start with the final merge.
- The icon is the Bootstrap Icon "columns-gap" in `#339AF0` (README), rasterized to PNG;
  there is no source file in the repo.

## Manifest

- `action.default_popup` = `popup.html`; icons 16/32/48/128.
- Background service worker `scripts/background.js`, loading the helpers with `importScripts`.
- No content scripts: the page code is injected on demand with `chrome.scripting.executeScript`.
- `permissions`: `activeTab`, `scripting`, `storage`; no host permissions, so no install warning.
- `incognito: "spanning"`: one extension instance shared with incognito windows
  (only active if the user enables the extension for incognito).
- `commands.load-apply` ("Load & apply page settings") without `suggested_key`,
  so it has no shortcut until the user assigns one.
- Missing optional fields: `homepage_url`, `minimum_chrome_version`, `default_title`,
  i18n (`default_locale`/`_locales`).

## Behaviour

### Settings model (`src/scripts/functions/settings.js`, `src/scripts/functions/storage.js`)

- `PageSettings`: `zoomFactor` (1.0 = 100 %), `scrollX`, `scrollY` (pixels)
  and `elements` (a CSS selector or `null`).
  Defaults: zoom 1.0, scroll 0/0, no selector.
- Stored in `chrome.storage.sync`, one item per hostname (key = `URL.hostname`, so
  `www.example.com` and `example.com` are separate), synced across the user's browsers.
- Export format: `{ "version": "1", "settings": { "<hostname>": PageSettings, ... } }`,
  pretty-printed JSON.

### Popup (`src/scripts/popup.js`, `src/popup.html`)

1. On load: reads the active tab's hostname and loads its stored settings into the form
   (defaults if nothing is stored) and shows the hostname.
   Then it probes whether it may script the page (opening the popup grants `activeTab`).
   If not (browser pages such as `edge://`, the extension stores, policy-blocked pages),
   it shows "This page does not allow changes by extensions" and disables the form,
   Get, Set, Reset and the save split button; the backup split button stays usable.
   On pages whose URL it may not read (browser pages, `about:blank`) the website shows "unknown";
   source views (`view-source:`) can be scripted and are not blocked
   (both verified at runtime; only the first is covered by tests).
2. Form fields: zoom in percent, scroll X and Y in pixels, and a textarea for the selector.
   Values are parsed with `parseFloat`; a value that is not a number shows as `-`.
3. Status badge: "Saved" (green), "Changed" (yellow) once a field differs from the loaded
   settings, "Unsaved" (red) after clearing or without a hostname.
4. **Get**: reads the page's current scroll position and the selector last applied to it
   (injected `readPageState`) and the zoom (`chrome.tabs.getZoom`) into the form.
5. **Set**: applies the form to the page: sets the zoom with scope `per-tab`
   (`chrome.tabs.setZoomSettings`, `chrome.tabs.setZoom`),
   then the injected `applyPageState` hides the elements and scrolls.
6. **Reset**: resets the form to the defaults and applies them to the page.
7. Save split button (floppy icon): the main button and **Store settings** save the form
   for the hostname (disabled without a hostname);
   **Load stored settings** reloads them into the form;
   **Clear stored settings** removes them from storage and resets the form
   (the page is not changed).
8. Backup split button (download icon): the main button and **Export all settings**
   download all stored settings as `page-settings-export-<YYYY-MM-DD-HHmmss>.json`
   (local time);
   **Import all settings** opens a file picker, reads a version 1 file,
   writes all its entries into storage (overwriting entries with the same hostname,
   keeping others) and shows an `alert` on success.
9. Fixed size 400 × 500 px; section titles are `<h6>` elements, not `<label>`s.

### Page access (`src/scripts/functions/page.js`)

- The popup and the keyboard command get `activeTab` for the active tab;
  the grant lasts until the tab navigates to another origin or is closed,
  also across switching tabs (Chromium `ActiveTabPermissionGranter`).
- `readPageState` and `applyPageState` are injected with `chrome.scripting.executeScript`
  and return their result directly; they are self-contained and keep no state in the page.
- Apply: replaces one `<style>` element in the page (`id="page-settings-hide-elements"`,
  the selector in `data-selector`) with the rule `<selector> { display: none !important; }`,
  which also hides matching elements added later; an empty selector removes it.
  Then it scrolls `documentElement` and `body`.
- Reading takes the scroll position as the maximum of `documentElement`, `body` and `window`,
  and the selector from the `<style>` element (`null` if there is none).

### Service worker (`src/scripts/background.js`)

- On the `load-apply` command it loads the active tab's stored settings and applies them,
  or the defaults when nothing is stored; other tabs are not changed.
  On pages it may not script, nothing happens (verified by tests).

## Known issues and observations

Observed by code reading; not yet verified at runtime unless stated.

1. **Status badge logic** (verified by tests):
   "Saved" is meant as "the form matches the stored settings";
   the wording and the "dirty" status are to be reworked.
   - With nothing stored it shows "Changed": the default selector `null` and the empty field
     `""` compare as different.
   - Get updates the status before the fields, so it compares the form as it was before Get
     with the page; a second Get then shows "Saved" even when the page differs from storage.
   - Set does not update the status; the next edit compares with the values set, not stored.
2. **Invalid selector**: the browser ignores the style rule, so nothing is hidden,
   and the popup shows no error.
   The selector is inserted into the rule as typed, so braces in it can add other CSS rules.
   Both verified by tests.
3. **Keyboard command without feedback**: on pages the extension may not script,
   the command does nothing and gives no feedback;
   where it may read the URL (the extension's own pages) it logs an error to the service worker's
   console, on browser pages not even that (verified by tests).
4. **Import**: entries are not validated before they are written to storage;
   `importSettingsFromFile` resolves even after rejecting, and a failed import
   only logs to the console.
   A stored entry that is not an object (a string, number or `null`, which an import can write)
   makes `isPageSettings` throw: the popup on that website stays empty
   and the export of all settings fails (verified by a probe, not covered by tests).
5. **No input validation**: values are read with `parseFloat` and stored as they are
   (verified by tests): negative values and the results of lenient parsing are stored;
   a non-numeric value (`NaN`) is dropped by storage together with its field,
   loading then ignores the incomplete entry, so the website's stored settings are lost.
   Applying them (verified by tests):
   - Zoom: empty or non-numeric is rejected by the browser and logged, the zoom stays;
     0 or negative resets to the default zoom (`tabs.setZoom` treats them so);
     values outside the browser's own range of 25 % to 500 % are applied (10 %, 1000 %).
   - Scroll: empty, non-numeric or negative scrolls to 0,
     beyond the page stops at its end, decimals are rounded by the browser.
   - Parsing is lenient and not localized: trailing text is ignored (`150%`, `300px`),
     exponents are read (`1e2`), and a decimal comma ends the number (`1,5` zooms to 1 %).
   The loose `==`/`!=` comparisons in `popup.js` and `settings.js` that rely on this
   are marked with `biome-ignore` until values are validated.
6. **`storage.sync` quotas** (about 100 KB in total, 8 KB per item, 512 items)
   limit the number of websites and are not handled.
7. **Dead code**: `isTabInfo` (checks fields `x` and `y` that tab info objects do not have)
   is unused; the status label's `else` branch is unreachable.
   Redundant checks: `isString` after `isHostnameValid`, the outer `try` in `createTabInfo`.
   The service worker loads the whole shared scripts it mostly does not use,
   including the import and export code, which uses `FileReader`, `window` and `document`
   that a service worker does not have.
8. **Logging**: `console.log` calls in the service worker and the popup.
9. **Accessibility**: form fields have no associated labels,
    the icon buttons and split toggles have no accessible names.
10. **README** says "JQuery query string" for what is a CSS selector,
    describes building with TypeScript and npm, and has no screenshots or store-listing text.
