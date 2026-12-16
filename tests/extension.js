import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { test as base, chromium } from "@playwright/test";

const extensionPath = fileURLToPath(new URL("../src", import.meta.url));

// Chromium derives the ID of an unpacked extension from its path:
// the first 32 hex digits of the SHA-256, mapped from 0-f to a-p.
const extensionId = [...createHash("sha256").update(extensionPath).digest("hex").slice(0, 32)]
    .map((digit) => String.fromCharCode(97 + Number.parseInt(digit, 16)))
    .join("");

export const popupUrl = `chrome-extension://${extensionId}/popup.html`;

export const test = base.extend({
    // biome-ignore lint/correctness/noEmptyPattern: Playwright reads fixture dependencies from it.
    context: async ({}, use) => {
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
});

export const expect = test.expect;
