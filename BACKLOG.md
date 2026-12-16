# Backlog

> **Temporary document** for the overhaul, deleted together with `CURRENT-STATE.md`
> when the overhaul is finished.

Open decisions, feature ideas and remaining work of the overhaul.
Add items when such work comes up, remove them when done or dropped
(the git history keeps the record).
An entry is not a request: do not start on it unless asked.

## Open decisions (to be discussed step by step)

### Scope and behaviour

- Scope: the main goal stays making a video as big as the window allows
  (see "Purpose" in `CURRENT-STATE.md`);
  the extension may evolve to be more broadly useful for the public.
  Applying on purpose and not keeping settings across navigation stay the default
  (`per-tab` zoom fits that; `per-origin` would keep the zoom for the website).
- Direction (tentative, to be confirmed with a prototype on real video websites):
  "maximize element" is the fast main mechanism for videos,
  and zoom, scroll position and hiding elements stay as additional mechanisms
  for everything else and for what maximizing alone does not solve.
  - Maximize element: a stored selector for the player container,
    shown filling the window (possibly in the top layer as a popover);
    independent of window size, but players may break when restyled.
    If it breaks players on the maintainer's video websites, rethink the direction.
  - The website's own player controls must keep working:
    maximize the player container (which holds the controls), not only the `<video>`.
  - Options for flexibility, for example: without border, as a modal popup over the page,
    with the video title shown.
  - How the mechanisms combine in one setting and one keyboard command,
    and how the popup presents them.
- Scroll position: pixels (today), a relative position, or scrolling an element into view
  (a selector, independent of window size and layout),
  and when to apply it on pages that load content late.
- Hiding elements: an injected style rule (`display: none !important`)
  would also hide elements added later and is easy to undo;
  one selector or a list; validating the selector and reporting errors.
- What settings belong to: hostname (today), origin, or URL path patterns;
  whether `www.` and subdomains share settings.
- Keyboard commands: keep `load-apply`, give it a suggested shortcut, add others.
- Incognito: `spanning` (today) or `split`; incognito must stay supported.
  Both share the stored settings (`chrome.storage.sync` and `.local` are shared
  between regular and incognito in either mode), so decide on other grounds.
- Popup design: what the Get, Set, Reset, save and backup actions become,
  and how status and errors are shown.

### Permissions and data

- Permission model: a content script on every website and the `tabs` permission (today),
  versus `activeTab` with `scripting` on demand,
  or optional host permissions granted per website (needed for applying automatically).
  `activeTab` fits applying on purpose: the keyboard command and the toolbar action grant it,
  it lasts until the user navigates away and shows no warning at install;
  without a content script on every website, the scripts can become ES modules.
  Code injected with `scripting.executeScript` stays in the page until it navigates or reloads,
  across tab switches, like today's content script;
  injecting again reuses the same isolated world.
  So applied settings and "Get" keep working.
  The toolbar icon is no longer disabled on pages without the content script;
  the popup reports pages it cannot access (`edge://` pages, the store) instead.
  To verify in a prototype: that opening the popup grants it,
  and that switching tabs and back keeps the grant.
- Reading the applied state back from the page instead of keeping it in script variables:
  hidden elements as an injected `<style>` element (removing it undoes them),
  zoom from `tabs.getZoom`, scroll position live from the page,
  the maximized element by a marker attribute;
  "Get" then stays correct after repeated injection or an extension reload.
- Settings storage mechanism, to be discussed as a whole:
  `storage.sync` (today, synced, about 100 KB) or `storage.local`;
  how settings are structured (today one unversioned entry per hostname)
  and fit the new mechanisms (maximize element and the additional ones);
  versioning and upgrading stored settings (see the settings rework under feature ideas);
  the `storage.sync` quotas (known issue in `CURRENT-STATE.md`).
- Import and export mechanism, to be discussed as a whole:
  what it is for next to synced storage (backup, moving between browsers or profiles);
  the file format and whether the version 1 export format stays importable;
  all settings or chosen websites; whether an import replaces or merges;
  a real file download, validation and error messages
  (known issues in `CURRENT-STATE.md`).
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

## Other extensions (store research, 2026-12-16)

Not installed or tried; numbers from Edge Add-ons and chrome-stats.com.

- Video maximizing:
  - Chrome: "Video Maximizer – Zoom to Fill" (trophygeek, 20,000 users, 4.8)
    enlarges the main video to fill the window with only `activeTab` and `storage`,
    so "maximize element" with `activeTab` works in practice.
    Open source under CC BY-SA 4.0 (github.com/trophygeek/universalvideomaximizer):
    ideas are free to use, copying its code would make this extension share-alike.
    Not on Edge Add-ons.
    Others: "Maximize Video" (20,000), "Windowed" (90,000, turns the website's fullscreen
    into a window or popup), small or YouTube-only ones.
  - Edge: hardly anything; "Full Screen for Microsoft Edge" (Stefan vd, 21,000+)
    is mainly real fullscreen with a video option, "VideoStage" is new with 10 users.
  - Not checked: whether these keep the website's own player controls.
- Hiding elements: many extensions on both stores and content blockers (uBlock Origin);
  nearly all have an element picker and hide automatically and permanently per website.
- Scroll and zoom per website: single-purpose extensions (for example ZoomCraft,
  Mark Scroll Positions).
- Nothing found that combines maximizing with hiding, scrolling and zoom,
  saved per website and applied on purpose.
  The store listing should lead with the video use case.

## Feature ideas

Possible new features, not decided; to be considered when the scope is discussed.

- Applying settings automatically when a page loads, as an option per website
  next to applying on purpose (needs host permissions for those websites).
- Element picker: pick the element to maximize, scroll to or hide by clicking it on the page,
  instead of typing a CSS selector (typing stays possible);
  comparable element-hiding extensions nearly all have one.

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
