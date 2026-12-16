# Backlog

> **Temporary document** for the overhaul, deleted together with `CURRENT-STATE.md`
> when the overhaul is finished.

Open decisions, feature ideas and remaining work of the overhaul.
Add items when such work comes up, remove them when done or dropped
(the git history keeps the record).
An entry is not a request: do not start on it unless asked.

## Open decisions (to be discussed step by step)

### Scope and behaviour

- What the extension is for: which of zoom, scroll position and hiding elements stay,
  and whether anything is added.
- Applying settings automatically when a page loads, instead of only by hand
  (Set or the keyboard command); per website opt-in or always.
- Zoom: the browser already remembers zoom per website (`per-origin`),
  while the extension sets `per-tab` zoom, which navigation resets.
  Decide whether the extension keeps its own zoom, uses `per-origin`, or drops zoom.
- Scroll position: pixels or a relative position,
  and when to apply it on pages that load content late.
- Hiding elements: an injected style rule (`display: none !important`)
  would also hide elements added later and is easy to undo;
  one selector or a list; validating the selector and reporting errors.
- What settings belong to: hostname (today), origin, or URL path patterns;
  whether `www.` and subdomains share settings.
- Keyboard commands: keep `load-apply`, give it a suggested shortcut, add others.
- Incognito: `spanning` (today), `split`, or not supported.
- Popup design: what the Get, Set, Reset, save and backup actions become,
  and how status and errors are shown.

### Permissions and data

- Permission model: a content script on every website and the `tabs` permission (today),
  versus `activeTab` with `scripting` on demand,
  or optional host permissions granted per website (needed for applying automatically).
- Storage: `storage.sync` (today, synced, about 100 KB) or `storage.local`.
- Export and import: a real file download, validation, error messages,
  and whether the version 1 export format stays importable.
- Moving the maintainer's existing settings:
  an extension installed from the store has a different ID than the unpacked one,
  so its storage starts empty; importing an export is the way across.
  The maintainer's settings are backed up as a version 1 export (2026-12-16).

### Project

- Display name of the extension in the browser and the store (today "Page Settings").
- Which of the sibling's decisions to adopt as they are, confirmed part by part
  when taking them over (`F:\OpenMultipleUrlsBrowserExtension\AGENTS.md`, see `AGENTS.md`):
  ES modules (see below);
  English and German.
- Script structure when the code is reworked: ES modules like the sibling
  for the popup and the service worker (`"type": "module"` is documented),
  while content scripts cannot be modules (the extension docs offer no such option);
  how the content script then gets its helpers depends on the permission model.
- Testing approach for what the sibling did not need:
  content script, zoom, storage and the service worker in end-to-end tests.

## Feature ideas

Possible new features, not decided; to be considered when the scope is discussed.

- Settings rework (planned in 2021):
  - a version 2 settings type;
  - store the settings together with their version;
  - upgrade stored settings to the current version when they are read or written;
  - export and import the settings directly from and to storage.

## Work

- Address the warnings behind the `noUnusedVariables` override for `src/scripts/functions/`
  in `biome.json` (see `AGENTS.md`), so the override can be removed:
  helpers that only look unused because the classic scripts share globals,
  and the really unused ones (`isTabInfo`, `sendRuntimeMessage`, `setElementsStateToPage`).
- Once the scope is settled: revisit the GitHub description and topics.
- Fix and cover the known issues in `CURRENT-STATE.md`.
- Modernise the extension to current Edge extension best practices
  (manifest fields, i18n, accessibility, permissions review).
- Replace Bootstrap with own CSS (and the dropdown menus with own markup).
- Follow the browser's light or dark theme.
- Icon: an own SVG source rendered to the PNG sizes,
  replacing the rasterized Bootstrap Icon.
- Store listing (description, search terms, screenshots, privacy disclosure:
  settings are stored in the browser and synced by it, nothing is sent elsewhere).
- Release skill: take over the sibling's `.claude/skills/release/SKILL.md`
  and its rules in `AGENTS.md` (release pull request, release notes, Edge Add-ons upload),
  adapted to this extension: zip name, smoke test, notes for the reviewers
  explaining the permissions, the first submission as a new product,
  and the store listing once it exists.
- Rewrite `README.md` as repository documentation.
- At the end of the overhaul, keep this repository and the sibling extension aligned:
  - in `AGENTS.md`, replace the line about the sibling as the guiding document
    with a rule to keep the sibling's `AGENTS.md`, technologies and structure in mind,
    so the two repositories do not drift apart unintentionally;
  - send the sibling's session a message to add the same rule there
    and to state there that it is an Edge extension,
    without wording like "primary" or Chrome as a further browser.
