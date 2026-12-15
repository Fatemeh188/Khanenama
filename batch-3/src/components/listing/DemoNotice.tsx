import { Badge } from "@/components/ui/Badge";

/** نوار شفاف‌سازی: داده‌های این صفحه نمایشی است (قانون پروژه). تا فاز ۴ در همه‌ی صفحات داده‌دار نمایش داده می‌شود. */
export function DemoNotice({ children = "آگهی‌ها، قیمت‌ها و مشاوران این صفحه نمایشی‌اند و واقعی نیستند." }: { children?: React.ReactNode }) {
  return (
    <div role="note" className="flex items-center gap-2 rounded-[var(--radius-control)] border border-gold-500/40 bg-gold-500/10 px-4 py-2.5 text-sm text-ink-800">
      <Badge tone="demo">داده‌ی نمایشی</Badge>
      <span>{children}</span>
    </div>
  );
}
