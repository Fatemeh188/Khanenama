import { ok } from "@/lib/api-handler";
import { HttpError } from "@/lib/http";
import { MAX_IMAGE_BYTES } from "@/modules/property/images";
import { mutate } from "@/modules/property/api";
import { uploadsEnabled } from "@/modules/property/container";
import { PropertyError } from "@/modules/property/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs"; // sharp به Node نیاز دارد

export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  mutate(req, async ({ user, svc }) => {
    if (!uploadsEnabled()) throw new PropertyError("CONFLICT", "آپلود تصویر در این محیط فعال نیست.");
    // سقف حجم پیش از خواندن بدنه (با کمی فضا برای مرزهای multipart)
    if (Number(req.headers.get("content-length") ?? 0) > MAX_IMAGE_BYTES + 64 * 1024) throw new HttpError(413, "حجم تصویر بیش از ۴ مگابایت است.");
    let file: FormDataEntryValue | null;
    try { file = (await req.formData()).get("file"); } catch { throw new HttpError(400, "قالب درخواست نامعتبر است."); }
    if (!(file instanceof File)) throw new HttpError(400, "فایلی ارسال نشده است.");
    const img = await svc.addImage(user, (await params).id, Buffer.from(await file.arrayBuffer()));
    return ok({ image: { id: img.id, url: img.url } }, 201);
  });
