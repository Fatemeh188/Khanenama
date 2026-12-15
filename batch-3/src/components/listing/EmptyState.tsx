import { EmptyBlock } from "@/components/ui/EmptyBlock";

export function EmptyState({ title = "نتیجه‌ای پیدا نشد", hint = "فیلترها را کمی کم‌تر کنید یا جست‌وجوی دیگری انجام دهید.", resetHref }: { title?: string; hint?: string; resetHref: string }) {
  return <EmptyBlock kind="search" title={title} hint={hint} action={{ href: resetHref, label: "حذف فیلترها" }} />;
}
