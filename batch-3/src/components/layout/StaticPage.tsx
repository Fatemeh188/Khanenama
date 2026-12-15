import type { ReactNode } from "react";
import { PageHero } from "@/components/ui/PageHero";
import { Container } from "@/components/ui/Container";
import { Card } from "@/components/ui/Card";

/** قالب صفحه‌های متنی (درباره، تماس، قوانین، …). */
export function StaticPage({ title, subtitle, draft = false, children }: { title: string; subtitle?: string; draft?: boolean; children: ReactNode }) {
  return (
    <>
      <PageHero title={title} subtitle={subtitle} />
      <Container className="py-8">
        {draft && (
          <p role="note" className="mb-4 rounded-[var(--radius-control)] border border-gold-500/40 bg-gold-500/10 px-4 py-2.5 text-sm text-ink-800">
            این متن پیش‌نویس است و پیش از انتشار نهایی باید توسط مسئول حقوقی بازبینی شود.
          </p>
        )}
        <Card className="max-w-3xl p-6 leading-8 sm:p-8 [&_h2]:mb-2 [&_h2]:mt-6 [&_h2]:text-lg [&_h2]:font-extrabold [&_h2:first-child]:mt-0 [&_p]:text-ink-800/90 [&_ul]:list-disc [&_ul]:ps-6">
          {children}
        </Card>
      </Container>
    </>
  );
}
