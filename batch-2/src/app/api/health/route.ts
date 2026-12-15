export const dynamic = "force-dynamic";

/** بررسی سلامت برای مانیتورینگ/استقرار. عمداً هیچ جزئیات پیکربندی یا راز را برنمی‌گرداند. */
export function GET() {
  return Response.json({ ok: true, service: "khanenama" }, { headers: { "Cache-Control": "no-store" } });
}
