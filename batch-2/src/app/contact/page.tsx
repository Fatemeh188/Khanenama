import type { Metadata } from "next";
import { StaticPage } from "@/components/layout/StaticPage";

export const metadata: Metadata = { title: "تماس با ما" };

export default function ContactPage() {
  return (
    <StaticPage title="تماس با ما" subtitle="نظر، پیشنهاد یا مشکل خود را با ما در میان بگذارید">
      <h2>راه‌های ارتباطی</h2>
      <p>ایمیل پشتیبانی: <bdi className="ltr">support@khanenama.example</bdi></p>
      <p>این نشانی نمونه است و پیش از انتشار نهایی با نشانی واقعی جایگزین می‌شود. فرم تماس آنلاین پس از راه‌اندازی بک‌اند (فاز ۵) اضافه خواهد شد.</p>
      <h2>همکاری مشاوران</h2>
      <p>اگر مشاور املاک هستید و می‌خواهید به خانه‌نما بپیوندید، پس از فعال شدن ثبت‌نام (فاز ۳) می‌توانید درخواست مشاور شدن ثبت کنید. نشان «تأییدشده» پس از بررسی ناظر داده می‌شود.</p>
    </StaticPage>
  );
}
