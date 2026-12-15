/** اعتبارسنجی تصویر آپلودی بر اساس **محتوای واقعی** فایل (نه نام یا Content-Type اعلامی). */

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // سقف بدنه‌ی تابع Serverless ورسل ≈ ۴٫۵MB
export const MAX_IMAGES_PER_PROPERTY = 10;
export type ImageKind = "jpeg" | "png" | "webp";

export function detectImageType(buf: Buffer): ImageKind | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return "webp";
  return null;
}

export type ImageCheck = { ok: true; kind: ImageKind } | { ok: false; error: string };

export function checkImage(buf: Buffer): ImageCheck {
  if (buf.length === 0) return { ok: false, error: "فایل خالی است." };
  if (buf.length > MAX_IMAGE_BYTES) return { ok: false, error: "حجم تصویر باید کمتر از ۴ مگابایت باشد." };
  const kind = detectImageType(buf);
  if (!kind) return { ok: false, error: "فقط تصویر JPEG، PNG یا WebP پذیرفته می‌شود." };
  return { ok: true, kind };
}

/** تبدیل تصویر به WebP با حداکثر عرض ۱۶۰۰ و حذف متادیتا (EXIF/GPS). sharp فقط هنگام اجرا بارگذاری می‌شود. */
export async function processImage(input: Buffer): Promise<{ data: Buffer; mime: "image/webp" }> {
  const sharp = (await import("sharp")).default;
  const data = await sharp(input, { failOn: "error", limitInputPixels: 50_000_000 })
    .rotate() // اعمال جهت EXIF پیش از حذف آن
    .resize({ width: 1600, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer(); // sharp به‌طور پیش‌فرض متادیتا را حذف می‌کند
  return { data, mime: "image/webp" };
}
