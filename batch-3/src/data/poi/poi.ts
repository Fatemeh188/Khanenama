import type { Poi } from "../../modules/poi";

/**
 * مکان‌های واقعی (ایستگاه مترو، مدرسه). عمداً خالی است: تا داده‌ی واقعی وارد نشود، فیلتر نزدیکی در سایت نمایش داده نمی‌شود.
 * با `npm run import:poi -- overpass.json` از خروجی Overpass/OpenStreetMap پر می‌شود (docs/PROXIMITY-DATA.md).
 */
export const POIS: Poi[] = [];
