/**
 * استفاده: npm run import:poi -- مسیر/overpass.json
 * فایل JSON خروجی Overpass را به src/data/poi/poi.ts تبدیل می‌کند (راهنما: docs/PROXIMITY-DATA.md).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { overpassToPois } from "../src/modules/poi/overpass.ts";

const QUERY = `[out:json][timeout:90];
area["name:en"="Tehran"]["boundary"="administrative"]->.a;
( node(area.a)["railway"="station"]["station"="subway"];
  node(area.a)["amenity"="school"];
  way(area.a)["amenity"="school"]; );
out center;`;

/** --fetch: مستقیم از Overpass می‌گیرد (نیاز به اینترنت)؛ وگرنه مسیر فایل JSON را می‌خواند. */
async function load(): Promise<unknown> {
  const arg = process.argv[2];
  if (arg === "--fetch") {
    const res = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: new URLSearchParams({ data: QUERY }), signal: AbortSignal.timeout(120_000) });
    if (!res.ok) throw new Error(`Overpass پاسخ ${res.status} داد؛ کمی بعد دوباره امتحان کنید یا فایل را دستی بدهید.`);
    return res.json();
  }
  if (!arg) { console.error("استفاده: npm run import:poi -- --fetch   یا   npm run import:poi -- مسیر/overpass.json"); process.exit(1); }
  return JSON.parse(readFileSync(arg, "utf8"));
}

const pois = overpassToPois(await load());
const metro = pois.filter((p) => p.type === "metro").length;
writeFileSync(new URL("../src/data/poi/poi.ts", import.meta.url), `import type { Poi } from "../../modules/poi";\n\n/** تولیدشده با import:poi از داده‌ی OpenStreetMap (© مشارکت‌کنندگان OpenStreetMap، ODbL). دستی ویرایش نکنید. */\nexport const POIS: Poi[] = ${JSON.stringify(pois, null, 1)};\n`);
console.log(`انجام شد: ${metro} ایستگاه مترو، ${pois.length - metro} مدرسه.`);
