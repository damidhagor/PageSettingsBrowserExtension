# Backlog

> **Temporary document** for the overhaul, deleted together with `CURRENT-STATE.md`
> when the overhaul is finished.

Open decisions and remaining work of the overhaul.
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
- Storage: `storage.sync` (today, synced, about 100 KB) or `storage.local`;
  a versioned settings format with migration (the plan from `to-do.txt`).
- Export and import: a real file download, validation, error messages,
  and whether the version 1 export format stays importable.
- Moving the maintainer's existing settings:
  an extension installed from the store has a different ID than the unpacked one,
  so its storage starts empty; importing an export is the way across.

### Project

- Display name of the extension in the browser and the store (today "Page Settings").
- Whether to adopt the sibling's decisions as they are
  (`F:\OpenMultipleUrlsBrowserExtension\AGENTS.md`):
  Edge (primary) and Chrome only; plain HTML/CSS/JS with ES modules and no build step;
  Biome; Playwright tests run in Docker; GitHub Actions CI; Dependabot;
  English and German; publishing on Edge Add-ons with a manual release workflow.
- Testing approach for what the sibling did not need:
  content script, zoom, storage and the service worker in end-to-end tests.

## Work

- Rename the local folder to `F:\PageSettingsBrowserExtension`
  (close the Claude session and Visual Studio first),
  and move Claude's project memory from `~\.claude\projects\F--PageSettingsChromeExtension\`
  to `F--PageSettingsBrowserExtension\`.
- Once CI exists: add its check as a required status check to the "Default" ruleset,
  as in the sibling ("Lint and test", branch up to date before merging).
- Once the scope is settled: revisit the GitHub description and topics.
- `AGENTS.md` with the rules for agents, `.editorconfig` and `.gitattributes`
  (normalize line endings to LF).
- Fix and cover the known issues in `CURRENT-STATE.md`.
- Modernise the extension to current Chrome/Edge extension best practices
  (manifest fields, i18n, accessibility, permissions review).
- Follow the browser's light or dark theme.
- Icon: an own SVG source rendered to the PNG sizes,
  replacing the rasterized Bootstrap Icon.
- Store listing (description, search terms, screenshots, privacy disclosure:
  settings are stored in the browser and synced by it, nothing is sent elsewhere).
- Rewrite `README.md` as repository documentation.
- Clean up: `package.json` metadata, `to-do.txt` (folded into this backlog),
  the committed build output.
