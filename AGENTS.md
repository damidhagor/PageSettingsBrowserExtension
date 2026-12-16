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
  No build step, bundler, framework or TypeScript.
- No type checking (no `@ts-check`, no type declaration packages);
  JSDoc comments are fine as documentation.
- The scripts are classic scripts sharing globals, not ES modules,
  because the content script shares helpers with the popup and the service worker
  and content scripts cannot be modules.
  This is a straight port of the former TypeScript and changes when the code is reworked.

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
- Challenge a proposal, including your own, against the existing patterns of the repo
  before building it.
- The user is new to browser extension development:
  explain unfamiliar concepts and options briefly, and back recommendations with current sources.
- After an `edit` that touches a line boundary, check the diff for accidentally deleted text.
