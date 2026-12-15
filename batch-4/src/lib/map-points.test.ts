import { test } from "node:test";
import assert from "node:assert/strict";
import { toMapPoints } from "./map-points.ts";
import { DEMO_PROPERTIES } from "../data/demo/properties.ts";

test("demo listings get approximate neighborhood pins; unknown neighborhood is skipped", () => {
  const pts = toMapPoints(DEMO_PROPERTIES);
  assert.equal(pts.length, DEMO_PROPERTIES.length);
  assert.ok(pts.every((p) => p.approximate && p.lat > 35 && p.lat < 36.2));
  const first = DEMO_PROPERTIES[0]!;
  assert.deepEqual(toMapPoints([{ ...first, neighborhood: "ناشناس" }]), []);
});

test("real coordinates are used as is and invalid ones fall back", () => {
  const first = DEMO_PROPERTIES[0]!;
  const [a] = toMapPoints([{ ...first, lat: 35.7, lng: 51.4 }]);
  assert.equal(a?.approximate, false);
  assert.equal(a?.lat, 35.7);
  const [b] = toMapPoints([{ ...first, lat: Number.NaN, lng: 51.4 }]);
  assert.equal(b?.approximate, true);
});
