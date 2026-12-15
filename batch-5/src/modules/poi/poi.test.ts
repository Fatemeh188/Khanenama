import test from "node:test";
import assert from "node:assert/strict";
import { PoiIndex, parseProximity } from "./index.ts";
import { overpassToPois } from "./overpass.ts";
import { matchesListing, parseListingParams } from "../../lib/listing-query.ts";
import { normalizeFilters, filtersToHref } from "../saved-search/filters.ts";
import { DEMO_PROPERTIES } from "../../data/demo/properties.ts";
import { POIS } from "../../data/poi/poi.ts";

const base = DEMO_PROPERTIES[0]!;
const at = (lat: number, lng: number) => ({ ...base, lat, lng });
const idx = new PoiIndex([{ type: "metro", name: "ایستگاه الف", lat: 35.7, lng: 51.4 }, { type: "school", name: "مدرسه", lat: 35.8, lng: 51.5 }, { type: "metro", name: "", lat: 1, lng: 1 }, { type: "bad", name: "x", lat: 1, lng: 1 }, { type: "metro", name: "نامعتبر", lat: NaN, lng: 1 }]);

test("PoiIndex drops invalid rows; nearest distance in meters; null when none", () => {
  assert.equal(idx.pois.length, 2);
  assert.ok(idx.has("metro") && idx.has("school"));
  assert.equal(idx.nearest("metro", 35.7, 51.4), 0);
  const d = idx.nearest("metro", 35.7, 51.4045)!;
  assert.ok(d > 350 && d < 450, String(d)); // ≈ ۴۰۸ متر
  assert.equal(new PoiIndex([]).nearest("metro", 35.7, 51.4), null);
  assert.equal(idx.nearest("metro", NaN, 1), null);
});

test("shipped POI data starts empty (no invented coordinates)", () => { assert.equal(POIS.length, 0); });

test("parseProximity allows only 500/1000/2000", () => {
  assert.equal(parseProximity("1000"), 1000);
  for (const v of ["0", "999", "abc", undefined, "-500"]) assert.equal(parseProximity(v), undefined);
});

test("matchesListing proximity: filter applied only with data; far/unknown excluded", () => {
  const f = parseListingParams({ nearMetro: "500" }, { transactions: [base.transaction] });
  assert.equal(f.nearMetro, 500);
  assert.equal(matchesListing(at(35.7, 51.4), f), true); // بدون داده: فیلتر نادیده
  assert.equal(matchesListing(at(35.7, 51.4), f, idx.nearest), true);
  assert.equal(matchesListing(at(35.7, 51.41), f, idx.nearest), false);
  assert.equal(matchesListing({ ...base, lat: undefined, lng: undefined }, f, idx.nearest), false);
});

test("overpassToPois: subway stations & schools, skips unnamed/duplicates/other", () => {
  const out = overpassToPois({ elements: [
    { type: "node", lat: 35.7, lon: 51.4, tags: { railway: "station", station: "subway", "name:fa": "تجریش" } },
    { type: "node", lat: 35.7, lon: 51.4, tags: { railway: "station", station: "subway", "name:fa": "تجریش" } },
    { type: "way", center: { lat: 35.8, lon: 51.5 }, tags: { amenity: "school", name: "دبستان" } },
    { type: "node", lat: 35.7, lon: 51.4, tags: { railway: "station", station: "train", name: "راه‌آهن" } },
    { type: "node", lat: 35.7, lon: 51.4, tags: { amenity: "school" } },
  ] });
  assert.deepEqual(out.map((p) => [p.type, p.name]), [["metro", "تجریش"], ["school", "دبستان"]]);
  assert.throws(() => overpassToPois({}));
});

test("saved search keeps proximity through normalize → href → parse", () => {
  const f = normalizeFilters("/buy", { nearMetro: "1000", nearSchool: "500" });
  assert.equal(f.nearMetro, 1000);
  const href = filtersToHref("/buy", f);
  const sp = Object.fromEntries(new URL(href, "http://x").searchParams.entries());
  const back = parseListingParams(sp, { transactions: ["SALE"] });
  assert.equal(back.nearMetro, 1000);
  assert.equal(back.nearSchool, 500);
});
