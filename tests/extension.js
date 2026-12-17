import { createHash } from "node:crypto";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test as base, chromium } from "@playwright/test";

const sourcePath = fileURLToPath(new URL("../src", import.meta.url));

// Chromium derives the ID of an unpacked extension from its path:
// the first 32 hex digits of the SHA-256, mapped from 0-f to a-p.
function extensionIdOf(path) {
    return [...createHash("sha256").update(path).digest("hex").slice(0, 32)]
        .map((digit) => String.fromCharCode(97 + Number.parseInt(digit, 16)))
        .join("");
}

export const test = base.extend({
    // Host permissions for the test pages. Playwright cannot make the user gesture
    // that grants activeTab, so with host permissions the tests load a copy of the extension
    // whose manifest grants them instead.
    hostPermissions: [[], { option: true }],

    extensionPath: async ({ hostPermissions }, use) => {
        if (hostPermissions.length === 0) {
            await use(sourcePath);
            return;
        }
        const copyPath = await mkdtemp(join(tmpdir(), "page-settings-"));
        await cp(sourcePath, copyPath, { recursive: true });
        const manifestPath = join(copyPath, "manifest.json");
        const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
        manifest.host_permissions = hostPermissions;
        await writeFile(manifestPath, JSON.stringify(manifest));
        await use(copyPath);
        await rm(copyPath, { recursive: true, force: true });
    },

    context: async ({ extensionPath }, use) => {
        const context = await chromium.launchPersistentContext("", {
            channel: "chromium",
            args: [
                `--disable-extensions-except=${extensionPath}`,
                `--load-extension=${extensionPath}`,
            ],
        });
        await use(context);
        await context.close();
    },

    popupUrl: async ({ extensionPath }, use) => {
        await use(`chrome-extension://${extensionIdOf(extensionPath)}/popup.html`);
    },

    serviceWorker: async ({ context }, use) => {
        const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
        await use(worker);
    },
});

export const expect = test.expect;
