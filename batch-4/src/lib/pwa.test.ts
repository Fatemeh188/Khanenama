import { test } from "node:test";
import assert from "node:assert/strict";
import { detectInstallPlatform as d } from "./pwa.ts";

const SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
const CHROME_IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0 Mobile/15E148 Safari/604.1";
const ANDROID = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36";

test("نصب‌شده ⇒ هیچ پیشنهادی نمایش داده نمی‌شود", () => assert.equal(d(SAFARI, { standalone: true, hasPrompt: false }), "installed"));
test("iOS Safari ⇒ راهنمای دستی", () => assert.equal(d(SAFARI, { standalone: false, hasPrompt: false }), "ios-safari"));
test("کروم روی iOS ⇒ راهنمای مرورگر دیگر", () => assert.equal(d(CHROME_IOS, { standalone: false, hasPrompt: false }), "ios-other"));
test("اندروید با beforeinstallprompt ⇒ دکمه‌ی نصب", () => assert.equal(d(ANDROID, { standalone: false, hasPrompt: true }), "prompt"));
test("بدون رویداد نصب و غیر iOS ⇒ پشتیبانی نمی‌شود", () => assert.equal(d(ANDROID, { standalone: false, hasPrompt: false }), "unsupported"));
