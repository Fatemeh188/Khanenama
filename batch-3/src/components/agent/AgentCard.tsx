import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { Rating } from "@/components/ui/Rating";
import { formatNumber } from "@/lib/format/number";
import type { DemoAgent } from "@/data/demo/types";

export function VerifiedBadge({ verified }: { verified: boolean }) {
  // قانون پروژه: مشاور تأییدنشده هرگز «تأییدشده» نمایش داده نمی‌شود.
  return verified
    ? <Badge tone="success"><Icon name="shield" size={14} />تأییدشده</Badge>
    : <Badge tone="neutral">در انتظار تأیید</Badge>;
}

export function AgentCard({ agent: a }: { agent: DemoAgent }) {
  const href = `/agents/${a.id}`;
  return (
    <article className="overflow-hidden rounded-[var(--radius-card)] border border-sand-300/60 bg-cream-50 shadow-[var(--shadow-card)]">
      <div className="relative aspect-[5/4] overflow-hidden bg-cream-200">
        {a.photo
          ? <Image src={a.photo} alt={`تصویر ${a.name}`} fill sizes="(min-width:1024px) 22vw, (min-width:640px) 45vw, 100vw" className="object-cover object-top" />
          : <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-sand-300/50 text-6xl font-extrabold text-ink-700">{a.name.trim().charAt(0)}</div>}
        {a.topOfMonth && <Badge tone="featured" className="absolute end-3 top-3">★ مشاور برتر</Badge>}
        <Link href={`/login?next=${encodeURIComponent(href)}`} aria-label={`افزودن ${a.name} به علاقه‌مندی‌ها (نیازمند ورود)`}
          className="absolute start-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-cream-50/90 text-ink-700">
          <Icon name="heart" size={18} />
        </Link>
      </div>
      <div className="flex flex-col gap-2 p-4">
        <h3 className="text-lg font-extrabold">{a.name}</h3>
        <p className="text-sm text-ink-800/80">{a.agency}</p>
        <div className="flex flex-wrap items-center gap-2">{a.reviewCount > 0 && <Rating value={a.rating} count={a.reviewCount} />}<VerifiedBadge verified={a.verified} /></div>
        <ul className="flex items-center justify-between border-t border-sand-300/60 pt-3 text-xs text-ink-800/90">
          <li className="inline-flex items-center gap-1"><Icon name="calendar" size={15} />{formatNumber(a.experienceYears, 0)} سال سابقه</li>
          <li className="inline-flex items-center gap-1"><Icon name="home" size={15} />{formatNumber(a.activeListings, 0)} آگهی فعال</li>
        </ul>
        <div className="grid grid-cols-[1fr_auto] gap-2 pt-1">
          <Link href={href} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[var(--radius-control)] bg-brown-700 text-sm font-semibold text-on-brand hover:bg-brown-800">
            مشاهده پروفایل <Icon name="arrowLeft" size={16} />
          </Link>
          <Link href={`${href}#contact`} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-sand-400 px-4 text-sm font-semibold text-ink-800 hover:bg-cream-200">
            <Icon name="phone" size={16} />تماس
          </Link>
        </div>
      </div>
    </article>
  );
}
