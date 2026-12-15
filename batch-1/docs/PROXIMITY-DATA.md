# داده‌ی نزدیکی (مترو و مدرسه)

فیلتر «نزدیک مترو/مدرسه» فقط وقتی در سایت دیده می‌شود که `src/data/poi/poi.ts` داده‌ی واقعی داشته باشد (پیش‌فرض خالی است).

## گرفتن داده از OpenStreetMap
راه سریع: `npm run import:poi -- --fetch` (نیاز به اینترنت؛ کوئری زیر را خودش اجرا می‌کند). راه دستی:
1. در https://overpass-turbo.eu این کوئری را برای تهران اجرا کنید:
```
[out:json][timeout:60];
area["name:en"="Tehran"]["boundary"="administrative"]->.a;
( node(area.a)["railway"="station"]["station"="subway"];
  node(area.a)["amenity"="school"];
  way(area.a)["amenity"="school"]; );
out center;
```
2. با Export ← «raw OSM data» فایل JSON را ذخیره کنید (مثلاً `overpass.json`).
3. اجرا: `npm run import:poi -- overpass.json` ← فایل `src/data/poi/poi.ts` ساخته می‌شود؛ build را دوباره بزنید.

## نکته‌ها
- منبع OSM است و ممکن است ناقص باشد؛ نمایش ما «فاصله‌ی مستقیم از مختصات تقریبی آگهی» است، نه مسیر پیاده.
- مختصات آگهی عمداً تقریبی است (حریم خصوصی)، پس فاصله‌ها چند ده متر خطا دارند.
- مجوز ODbL: ذکر منبع «© مشارکت‌کنندگان OpenStreetMap» لازم است (در صفحه‌ی فیلتر آمده است).
