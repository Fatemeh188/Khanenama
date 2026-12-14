import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = { title: "آفلاین", robots: { index: false } };

/** این صفحه توسط Service Worker پیش‌کش می‌شود و هنگام قطع اینترنت نمایش داده می‌شود. */
export default function OfflinePage() {
  return (
    <Container className="flex flex-col items-center gap-4 py-24 text-center">
      <h1 className="text-2xl font-extrabold">اتصال اینترنت برقرار نیست</h1>
      <p className="max-w-md leading-8 text-brown-800/80">
        برای دیدن آگهی‌ها و اطلاعات به‌روز به اینترنت نیاز است. اتصال خود را بررسی کنید و دوباره تلاش کنید.
      </p>
    </Container>
  );
}
