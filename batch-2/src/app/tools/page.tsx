import type { Metadata } from "next";
import { PageHero } from "@/components/ui/PageHero";
import { Container } from "@/components/ui/Container";
import { Calculators } from "@/components/tools/Calculators";

export const metadata: Metadata = { title: "ابزارهای ملکی", description: "محاسبه‌ی قسط وام مسکن و تبدیل ودیعه و اجاره" };

export default function ToolsPage() {
  return (
    <>
      <PageHero title="ابزارهای ملکی" subtitle="قسط وام و تبدیل ودیعه به اجاره را سریع حساب کنید." />
      <Container className="max-w-4xl py-8"><Calculators /></Container>
    </>
  );
}
