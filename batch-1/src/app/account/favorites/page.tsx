import { EmptyBlock } from "@/components/ui/EmptyBlock";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { Card } from "@/components/ui/Card";
import { PropertyCard } from "@/components/property/PropertyCard";
import { getCurrentUser } from "@/modules/auth/current-user";
import { getPropertyService, isLiveData } from "@/modules/property/container";
import { toListing } from "@/modules/property/listing-map";

export const metadata: Metadata = { title: "علاقه‌مندی‌ها", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function FavoritesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account/favorites");
  const items = isLiveData() ? (await (await getPropertyService()).listFavorites(user)).map(toListing) : [];
  return (
    <Container className="flex flex-col gap-6 py-10">
      <h1 className="text-2xl font-extrabold">علاقه‌مندی‌ها</h1>
      {!isLiveData() ? <Card className="p-6 text-sm">این بخش به پایگاه‌داده نیاز دارد و در حالت نمایشی غیرفعال است.</Card>
        : items.length === 0 ? <EmptyBlock kind="heart" title="علاقه‌مندی‌هایتان خالی است" hint="روی قلب هر آگهی بزنید تا اینجا نگه داشته شود و بعداً مقایسه‌اش کنید." action={{ href: "/buy", label: "گشت در آگهی‌ها" }} />
        : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map((p) => <PropertyCard key={p.id} property={p} favorite={{ signedIn: true, isFavorite: true }} />)}</div>}
    </Container>
  );
}
