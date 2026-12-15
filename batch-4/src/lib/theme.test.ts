import test from "node:test";
import assert from "node:assert/strict";
import { THEME_INIT_SCRIPT, THEME_KEY, isThemePref, nextPref, resolveTheme } from "./theme.ts";

test("resolveTheme / nextPref / isThemePref", () => {
  assert.equal(resolveTheme("system", true), "dark");
  assert.equal(resolveTheme("system", false), "light");
  assert.equal(resolveTheme("light", true), "light");
  assert.equal(resolveTheme("dark", false), "dark");
  assert.deepEqual(["light", "dark", "system"].map((p) => nextPref(p as never)), ["dark", "system", "light"]);
  assert.equal(isThemePref("dark"), true);
  assert.equal(isThemePref("<script>"), false);
});

test("init script is valid JS and logic matches resolveTheme", () => {
  const run = (stored: string | null, sysDark: boolean) => {
    const attrs: Record<string, string> = {};
    const g = { localStorage: { getItem: (k: string) => (k === THEME_KEY ? stored : null) }, window: { matchMedia: () => ({ matches: sysDark }) }, document: { documentElement: { setAttribute: (k: string, v: string) => { attrs[k] = v; } } } };
    new Function("localStorage", "window", "document", THEME_INIT_SCRIPT)(g.localStorage, g.window, g.document);
    return attrs["data-theme"];
  };
  assert.equal(run(null, true), "dark");
  assert.equal(run(null, false), "light");
  assert.equal(run("light", true), "light");
  assert.equal(run("dark", false), "dark");
  assert.equal(run("garbage", true), "dark");
  assert.equal(run("system", false), "light");
});
