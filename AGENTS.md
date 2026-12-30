# AGENTS.md

Guidance for AI coding agents (and humans) working in this repository.
It is not user-facing documentation; it exists so agents work consistently.

**Keep this file up to date.**
Evaluate every mistake, trap, wrong assumption, correction or style choice from the user
for inclusion here.
Present proposed additions to the user; do not commit changes to this file without approval.

## Project

"Page Settings" is a Microsoft Edge extension that stores and restores per-website page settings:
zoom level, scroll position and elements to hide.
What it does today is described in `CURRENT-STATE.md`.

## Overhaul

The repository is being overhauled for a first release on Microsoft Edge Add-ons,
following the sibling extension in `F:\OpenMultipleUrlsBrowserExtension`.

- All overhaul work lives on the branch `modernization` until the final merge into `master`.
- `CURRENT-STATE.md` describes the repository and the extension as they are now;
  whenever a change affects something listed there (fixes an issue, changes tooling,
  manifest or behaviour), update it in the same change.
- `BACKLOG.md` holds the open decisions, feature ideas and the remaining work.
  Items of a plan that are left for later or need rework later become backlog items.
- Both files are temporary: before the final merge,
  what is still relevant moves into `README.md` and this file, and both are deleted.
- The sibling's `AGENTS.md` is the guiding document for tooling, conventions and processes.
  Take a part of it over into this file only in the change that implements that part,
  adapted to this repository; discuss deviations with the user first.

## Extension code

- `src/` is the extension root with everything that ships (manifest, HTML, JS, icons);
  it is exactly what gets loaded unpacked.
- **Plain HTML/CSS/JS, loaded directly by the browser.**
  No build step, bundler, framework or TypeScript, and no runtime dependencies.
- No type checking (no `@ts-check`, no type declaration packages);
  JSDoc comments are fine as documentation.
- The scripts are classic scripts sharing globals, not ES modules,
  a straight port of the former TypeScript; whether they become modules is open (`BACKLOG.md`).
- There are no content scripts: functions injected into a page with `scripting.executeScript`
  must be self-contained, using only their arguments and the page's DOM,
  because only the function's source is sent to the page.
- The popup follows the browser's light or dark theme:
  every color that differs between them is a variable in `:root` of `src/popup.css`,
  defined with `light-dark()`; rules use only these variables.

## Repository layout

- `src/` is the extension (see "Extension code").
- `tests/` holds the Playwright specs, their fixtures and `playwright.config.js`.
  Tests live outside `src/`, so they never ship.
- `package.json` and `package-lock.json` at the root are dev tooling only and never shipped.
- `biome.json`, `.editorconfig` and `.gitattributes` configure formatting, linting and line endings.
- `Dockerfile` only names the Playwright image (tag and digest) for lint and tests,
  locally and in CI.
- `.github/workflows/` holds the GitHub Actions workflows,
  `.github/dependabot.yml` configures Dependabot.

## Development environment

- **Node, npm and all dev tools run only in Docker**, in the official Playwright image
  named in `Dockerfile`, of the same version as `@playwright/test`
  and the same image as in the sibling extension.
  Never install them on the dev machine; no editor/IDE integration.
- The root `package.json` (private) has exactly two dev dependencies pinned to exact versions,
  `@playwright/test` and `@biomejs/biome`, plus `package-lock.json`.
  Adding any other package needs discussion first.
- `node_modules` lives in an anonymous container volume and never reaches the host
  (Docker leaves an empty, gitignored `node_modules` mount folder).
- If Docker is needed and Docker Desktop is not running, the agent may start it itself
  with `docker desktop start` and wait for the engine without asking.
  Run that command detached (in the background):
  started from a normal agent shell command, Docker Desktop stops again when the command ends.

Run lint and tests from the repo root (PowerShell):

```powershell
docker run --rm -v "${PWD}:/work" -v /work/node_modules -w /work `
  -e NPM_CONFIG_UPDATE_NOTIFIER=false (Get-Content Dockerfile | docker build -q -) `
  sh -c "npm ci --ignore-scripts --no-audit --no-fund --loglevel=error && npm run lint && npm test"
```

To apply lint and format fixes, replace `npm run lint && npm test` with `npm run lint -- --write`.

When bumping Playwright by hand, change `@playwright/test` and the image in `Dockerfile`
(tag and digest) to the same version.

## Testing

- **Playwright** runs all tests in one test run;
  end-to-end tests load `src/` as an unpacked extension in Playwright's bundled Chromium
  (fixture in `tests/extension.js`).
- `activeTab` needs a user gesture that Playwright cannot make:
  tests that script pages set `hostPermissions` for their test pages,
  and the fixture then loads a copy of `src/` whose manifest grants them.
  The test pages are served with `context.route`, the popup opens in a background tab
  so the page stays the active tab, and the keyboard command is fired with
  `chrome.commands.onCommand.dispatch` in the service worker,
  as Playwright cannot press browser shortcuts.
- Tests pin down the extension's current state, including what the rules in this file require.
  Any change of that state makes them fail, so it is noticed and made deliberately.
  Not everything a test checks is a rule.
- Known bugs are covered by tests marked `test.fail()` that state the intended behaviour;
  remove the marker when fixing the bug.
- Branded Edge and Chrome cannot load extensions under automation,
  so they need a manual smoke test before releases.

## Linting and formatting

**Biome**, configured in `biome.json` with the recommended rules only.
Formatting follows `.editorconfig` and ignored files follow `.gitignore`.
Biome does not read `max_line_length`, so the line width of 100 is also set in `biome.json`;
change both together.
HTML formatting is enabled in `biome.json`, as Biome's HTML formatter is experimental
and off by default; a Biome update can therefore change how HTML is formatted.

- `noUnusedVariables` is off for `src/scripts/functions/`:
  Biome checks each file as a module and cannot see that the classic scripts
  use each other's functions, so it reports every helper there as unused.
  The override goes away when the scripts become modules.

Errors fail lint and CI; warnings do not, but they are never accepted silently.
Raise every warning from any tool (lint, tests, npm, CI) with the user, new or pre-existing,
and fix it by default.

## CI

**GitHub Actions**, `.github/workflows/ci.yml`,
runs on every pull request and on every push to `master`.
Its "Lint and test" check is required to merge into `master`.

- The "Read image" job reads the image from `Dockerfile`;
  the "Lint and test" job runs lint and tests in it.
  "Lint and test" also runs, and fails, when "Read image" fails,
  because a skipped required check counts as passed.
  The test step also runs when lint fails.
- Lint uses `biome ci`, which reports problems as annotations on the pull request.
- With `CI` set, Playwright adds the `github` reporter (annotations) and an HTML report
  and keeps traces of failed tests;
  on failure, the report and traces are uploaded as the `playwright-report` artifact.
- A new workflow or a change to one is tested in its pull request:
  `pull_request` runs the workflow file of the pull request's merge commit.
  Triggers such as `workflow_dispatch` and `schedule` only work once the workflow is on `master`.

## Dependency updates

**Dependabot** opens one pull request per month with all updates
(npm dev dependencies, the image in `Dockerfile` and the GitHub Actions),
taking only releases at least 7 days old.

- It reads `.github/dependabot.yml` from `master` only.
- `Dockerfile` is a workaround: Dependabot cannot update a workflow's `container:` image
  (its `github-actions` ecosystem reads only `uses:`,
  its `docker` ecosystem only Dockerfiles and Kubernetes YAML).
  When working on dependencies or CI, check whether Dependabot supports `container:` images
  by now (its changelog, and dependabot-core issue #17153 for the related `services:`);
  once it does, move the image back into `ci.yml`
  and remove `Dockerfile`, the "Read image" job and the build in the local command.

## Releases and publishing

The extension is to be published on **Microsoft Edge Add-ons**.

- `src/manifest.json` is the only place the version lives, as `MAJOR.MINOR.PATCH`
  (semantic versioning).
- Releases come from `master` only.
  The "Release" workflow (`.github/workflows/release.yml`, started manually)
  zips the contents of `src/` and creates a draft GitHub release `v<version>`
  with the zip and generated notes.
- The maintainer publishes the release, which creates the tag,
  uploads the release's zip in Partner Center and submits it for review;
  there is no store API access.
  Partner Center: <https://partner.microsoft.com>.

## CI security rules

These apply to every CI workflow.

- The lint and test job has no secrets, `permissions: contents: read`
  and `persist-credentials: false`.
- The release job runs no npm, builds the zip from a fresh checkout of the exact commit
  (never from artifacts of other jobs)
  and is the only job with write access (`contents: write`, to create the release).
  No workflow holds store credentials.
- Pin versions and GitHub Actions by commit SHA, install npm dependencies with `--ignore-scripts`,
  release only on a manual trigger.

## Conventions

- **Line endings are LF** (`.editorconfig` and `.gitattributes`), UTF-8 without BOM, final newline.
  The `create` and `edit` tools can write CRLF: check new and changed files for `\r`
  and convert them to LF before reporting them done.
  Never mix line endings within a file.
- **Markdown: one sentence per line**; break longer sentences at clause boundaries
  so lines stay under about 100 characters (tables, links and code excepted).
- Readmes and docs describe the current state only; history and rationale belong in git history.
- Each fact has one home: rules in this file, the current state in `CURRENT-STATE.md`,
  open decisions, ideas and work in `BACKLOG.md`, nothing repeated in code comments or other files.

## Rules for agents

### Git and safety

- **Never commit or push without explicit consent from the user.**
  All changes must be reviewed first.
  Approving a plan covers making the changes, not committing them.
- Never run `git add`/`git stage` or unstage on your own initiative:
  the user stages files to review them, and touching the index disturbs that.
  Once the user approves specific files for a commit, staging and committing them is fine.
  Before committing, check `git status` for files marked `AM` (changed after staging)
  and tell the user.
- Present changes for review and propose a commit message in conventional-commit format;
  the user approves changes and message.
- Pushing is a separate approval.
  Do not ask to push after every commit; the user says when to push.
- `master` changes only through pull requests, which are squash-merged;
  the pull request's title and description become the commit message.
  The description documents the changes made, not features for users,
  and has no "Generated with" line.
- Change GitHub settings (repository, Actions, rulesets) or other external settings
  only after the user has reviewed and approved each change;
  propose each one with its effect first.
- Never change or delete anything outside this repository without explicit approval
  (other repos in `F:\` are read-only references).
- Never commit secrets (store API keys, OAuth tokens, signing keys).

### Working style

- Anything not documented in this file or decided in `BACKLOG.md` is undecided:
  discuss options with the user before introducing new tools, dependencies or processes,
  and do not document them here until they are decided.
- Prefer the maintainable, extensible solution over the smallest diff,
  but stay within what was asked and take one step at a time.
  Make small, focused changes;
  do not refactor or upgrade tooling as a side effect of an unrelated task.
- Be explicit about what is verified versus inferred.
  Research before reporting; do not play back guesses.
- For design topics, give a discussion with arguments and trade-offs
  rather than a stream of questions.
  For simple choices ask one question at a time.
  When the user asks a question, answer it first before changing anything.
- Do not ask permission for read-only checks.
- Keep the sibling extension in `F:\OpenMultipleUrlsBrowserExtension` in mind
  (its `AGENTS.md`, technologies and structure),
  so the two repositories do not drift apart unintentionally.
  Discuss deliberate differences with the user.
- Challenge a proposal, including your own, against the existing patterns of the repo
  before building it.
- Guideline, not a rule: design popup features for the typical flow
  (see "Purpose" in `CURRENT-STATE.md`) and for users who are not power users;
  keep technical detail out of the popup.
  Challenge this when a case calls for it.
- The user is new to browser extension development:
  explain unfamiliar concepts and options briefly, and back recommendations with current sources.
- After an `edit` that touches a line boundary, check the diff for accidentally deleted text.
