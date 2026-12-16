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
| Tests | Playwright (npm, run in Docker), see `AGENTS.md`; only a placeholder test that opens the popup |
| CI | GitHub Actions (`.github/workflows/ci.yml`): lint and tests on pull requests and pushes to `master` |
| Dependency updates | Dependabot (`.github/dependabot.yml`), monthly; not active before the final merge |
| Localization | none, English only, texts hard-coded in HTML and JS |
| Releases | "Release" workflow (`.github/workflows/release.yml`), not used yet: it runs only from `master` |
| Store listing | none (never published) |

## Repository

- `src/` is the extension root: `manifest.json`, `popup.html`, `popup.css`, `images/`,
  and `scripts/` with `background.js`, `content.js` and `popup.js`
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
- Content scripts (`settings.js`, `messages.js`, `types.js`, `content.js`)
  injected into every `http://` and `https://` page.
- `permissions`: `storage`, `tabs`, `downloads`.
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
2. Form fields: zoom in percent, scroll X and Y in pixels, and a textarea for the selector.
   Values are parsed with `parseFloat`; a value that is not a number shows as `-`.
3. Status badge: "Saved" (green), "Changed" (yellow) once a field differs from the loaded
   settings, "Unsaved" (red) after clearing or without a hostname.
4. **Get**: reads the page's current scroll position (content script) and zoom
   (`chrome.tabs.getZoom`) into the form; the selector is the one last applied to the page.
5. **Set**: applies the form to the page: sets the zoom with scope `per-tab`
   (`chrome.tabs.setZoomSettings`, `chrome.tabs.setZoom`), then the content script
   hides the elements and scrolls.
6. **Reset**: resets the form to the defaults and applies them to the page.
7. Save split button (floppy icon): the main button and **Store settings** save the form
   for the hostname (disabled without a hostname);
   **Load stored settings** reloads them into the form;
   **Clear stored settings** removes them from storage and resets the form
   (the page is not changed).
8. Backup split button (download icon): the main button and **Export all settings**
   open the export JSON as a `blob:` URL in a new tab (no file download);
   **Import all settings** opens a file picker, reads a version 1 file,
   writes all its entries into storage (overwriting entries with the same hostname,
   keeping others) and shows an `alert` on success.
9. Fixed size 400 × 500 px; section titles are `<h6>` elements, not `<label>`s.

### Content script (`src/scripts/content.js`)

- Answers messages from the popup and the service worker:
  `GetStatus` (always `true`), `GetPageSettings` (current scroll position),
  `SetPageSettings` (apply), `SetElementsState` (show or hide the elements).
- Apply: shows the elements hidden before, hides every element matching the selector
  with an inline `display: none`, then scrolls `documentElement` and `body`.
- Reading the scroll position takes the maximum of `documentElement`, `body` and `window`.

### Service worker (`src/scripts/background.js`)

- On `tabs.onActivated` and every `tabs.onUpdated` event it sends `GetStatus`
  to the active tab and enables the toolbar button only if the content script answers.
- On the `load-apply` command it loads the active tab's stored settings and applies them.

## Known issues and observations

Observed by code reading; not yet verified at runtime unless stated.

1. **Settings are never applied automatically**: only Set in the popup or the
   `load-apply` command apply stored settings; reloading or revisiting a page loses them.
2. **Per-tab zoom is reset on navigation** (stated in the `chrome.tabs` docs for the
   `per-tab` zoom scope), so a zoom set by the extension does not survive following a link.
3. **"Saved" without stored settings**: for a website without stored settings the popup
   loads the defaults and still shows "Saved".
4. **Invalid selector**: `querySelectorAll` throws in the content script's message handler,
   the popup gets no answer and shows no error.
5. **Dynamic content**: elements matching the selector that appear after applying
   (for example overlays added later) are not hidden.
6. **Toolbar button disabled where the content script is missing**: on pages opened before
   the extension was installed or updated (until reloaded), and on non-web pages.
   The status check runs on every `tabs.onUpdated` event (several per page load).
7. **Broad access**: the content script runs on every website and the `tabs` permission
   gives access to all tab URLs, which the store review and the install prompt will show.
8. **Unused permission**: `downloads` is requested but never used.
9. **Export is not a download**: it opens the JSON in a tab, the file name
   `exported-page-settings.json` is lost.
10. **Import**: entries are not validated before they are written to storage;
    `importSettingsFromFile` resolves even after rejecting, and a failed import
    only logs to the console.
11. **No input validation**: non-numeric zoom or scroll values become `NaN`
    and are applied and saved as they are.
    The loose `==`/`!=` comparisons in `popup.js` and `settings.js` that rely on this
    are marked with `biome-ignore` until values are validated.
12. **`storage.sync` quotas** (about 100 KB in total, 8 KB per item, 512 items)
    limit the number of websites and are not handled.
13. **Dead code**: the popup's handlers for `GetSettingsFromPage` and `SetSettingsToPage`
    (no sender), `setElementsStateToPage` and `isTabInfo` (checks fields `x` and `y`
    that tab info objects do not have) are unused; `sendRuntimeMessage` is unused;
    the status label's `else` branch is unreachable.
    Fallbacks that never apply (`?? createDefaultPageSettings()` and `?? false`
    after `sendTabMessage`, which rejects on falsy answers; `settings ??` in the content script)
    and redundant checks (`isString` after `isHostnameValid`, the outer `try` in `createTabInfo`).
    Each context loads whole shared scripts it mostly does not use:
    the content script and the service worker load the import and export code,
    which uses `FileReader` and `window` that a service worker does not have.
14. **Logging**: many `console.log` calls in the service worker and content script,
    including on every page.
15. **Accessibility**: form fields have no associated labels,
    the icon buttons and split toggles have no accessible names.
16. **README** says "JQuery query string" for what is a CSS selector,
    describes building with TypeScript and npm, and has no screenshots or store-listing text.
