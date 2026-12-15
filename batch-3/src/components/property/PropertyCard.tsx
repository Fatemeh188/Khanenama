import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { Rating } from "@/components/ui/Rating";
import { FavoriteButton } from "./FavoriteButton";
import { cn } from "@/lib/cn";
import { formatArea, formatNumber, formatTomanShort } from "@/lib/format/number";
import { AMENITY_LABEL, TRANSACTION_LABEL, type DemoProperty } from "@/data/demo/types";

export function priceLabel(p: DemoProperty): string {
  if (p.transaction === "SALE") return formatTomanShort(p.price ?? 0);
  if (p.transaction === "RENT") return formatTomanShort(p.monthlyRent ?? 0, "/ماه");
  return formatTomanShort(p.deposit ?? 0);
}

/** کارت آگهی (مطابق مرجع). `layout="list"` نمای فهرستی است. */
export function PropertyCard({ property: p, layout = "grid", priority = false, favorite }: { property: DemoProperty; layout?: "grid" | "list"; priority?: boolean; favorite?: { signedIn: boolean; isFavorite: boolean } }) {
  const href = `/properties/${p.id}`;
  const list = layout === "list";
  return (
    <article className={cn("group overflow-hidden rounded-[var(--radius-card)] border border-sand-300/60 bg-cream-50 shadow-[var(--shadow-card)]", list && "sm:flex")}>
      <div className={cn("relative aspect-[16/10] overflow-hidden", list && "sm:aspect-auto sm:w-72 sm:shrink-0")}>
        <Link href={href} tabIndex={-1} aria-hidden="true">
          {p.images[0] ? (
            <Image
              src={p.images[0]}
              alt=""
              fill
              sizes={list ? "(min-width:640px) 288px, 100vw" : "(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"}
              priority={priority}
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="absolute inset-0 bg-sand-300/50" />
          )}
        </Link>
        <Badge tone={p.transaction === "SALE" ? "sale" : "rent"} className="absolute end-3 top-3">
          {TRANSACTION_LABEL[p.transaction]}
        </Badge>
        {p.featured && <Badge tone="featured" className="absolute start-14 top-3">★ ویژه</Badge>}
        {p.images.length > 1 && <span className="absolute bottom-3 end-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">{formatNumber(p.images.length, 0)} عکس</span>}
        <FavoriteButton propertyId={p.id} title={p.title} initial={favorite?.isFavorite ?? false} signedIn={favorite?.signedIn ?? false} live={!!p.live} className="absolute start-3 top-3" />
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <h3 className="text-base font-extrabold leading-7">
          <Link href={href} className="hover:text-ink-600">{p.title}</Link>
        </h3>
        <p className="flex items-center gap-1.5 text-sm text-ink-800/80">
          <Icon name="pin" size={16} />
          {p.city}، {p.neighborhood}
        </p>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-800/90">
          <li className="inline-flex items-center gap-1"><Icon name="area" size={16} />{formatArea(p.area)}</li>
          <li className="inline-flex items-center gap-1"><Icon name="bed" size={16} />{formatNumber(p.bedrooms, 0)} خواب</li>
          {p.totalFloors && <li className="inline-flex items-center gap-1"><Icon name="floors" size={16} />{formatNumber(p.totalFloors, 0)} طبقه</li>}
        </ul>
        {list && p.amenities.length > 0 && (
          <p className="text-xs text-ink-500">{p.amenities.map((a) => AMENITY_LABEL[a]).join(" · ")}</p>
        )}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-1">
          <div>
            <p className="text-lg font-extrabold text-ink-900">{priceLabel(p)}</p>
            {p.transaction === "RENT" && p.deposit && <p className="text-xs text-ink-500">ودیعه: {formatTomanShort(p.deposit)}</p>}
            {p.reviewCount > 0 && <Rating value={p.rating} count={p.reviewCount} />}
          </div>
          <Link href={href} className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] bg-brown-700 px-4 text-sm font-semibold text-on-brand hover:bg-brown-800">
            مشاهده جزئیات
            <Icon name="arrowLeft" size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
}
