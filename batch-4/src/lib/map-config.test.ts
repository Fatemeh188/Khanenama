import test from "node:test";
import assert from "node:assert/strict";
import { resolveMapConfig } from "./map-config.ts";
import { buildCsp } from "./security-headers.ts";

test("resolveMapConfig: empty/invalid/http fall back to OSM", () => {
  for (const v of [undefined, "", "  ", "not a url", "http://x.example/style.json", "javascript:alert(1)"]) assert.deepEqual(resolveMapConfig(v), { styleUrl: null, origin: null });
});
test("resolveMapConfig: https style is accepted with origin", () => {
  const c = resolveMapConfig(" https://maps.example.ir/styles/day.json?key=abc ");
  assert.equal(c.origin, "https://maps.example.ir");
  assert.ok(c.styleUrl?.startsWith("https://maps.example.ir/styles/day.json"));
});
test("CSP: map origin allowed in img-src and connect-src; OSM tiles in connect-src too", () => {
  const csp = buildCsp({ mapOrigin: "https://maps.example.ir" });
  assert.match(csp, /img-src [^;]*https:\/\/maps\.example\.ir/);
  assert.match(csp, /connect-src [^;]*https:\/\/maps\.example\.ir/);
  assert.match(csp, /connect-src [^;]*https:\/\/\*\.tile\.openstreetmap\.org/);
  assert.doesNotMatch(buildCsp(), /maps\.example\.ir/);
});
