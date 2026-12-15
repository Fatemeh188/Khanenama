import type { DemoProperty } from "../data/demo/types";

/** امن‌سازی JSON برای قرار گرفتن داخل <script type="application/ld+json"> (جلوگیری از بستن تگ) */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}

const abs = (base: string, u: string) => (/^https?:\/\//i.test(u) ? u : `${base}${u.startsWith("/") ? "" : "/"}${u}`);

/** داده‌ی ساختاریافته‌ی آگهی (schema.org). فقط داده‌ی عمومی؛ آدرس دقیق یا تماس در آن نیست. */
export function buildListingJsonLd(p: DemoProperty, base: string): Record<string, unknown> {
  const price = p.transaction === "SALE" ? p.price : p.transaction === "RENT" ? p.monthlyRent : p.deposit;
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: p.title,
    description: p.description.slice(0, 300),
    url: `${base}/properties/${p.id}`,
    ...(p.images[0] ? { image: abs(base, p.images[0]) } : {}),
    about: { "@type": "Accommodation", numberOfRooms: p.bedrooms, floorSize: { "@type": "QuantitativeValue", value: p.area, unitCode: "MTK" }, address: { "@type": "PostalAddress", addressLocality: p.city, addressRegion: p.neighborhood, addressCountry: "IR" } },
    ...(price ? { offers: { "@type": "Offer", price, priceCurrency: "IRT" } } : {}),
  };
}

export const shareLinks = (url: string, text: string) => ({
  telegram: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
  whatsapp: `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`,
});
