import Link from "next/link";
import { SITE } from "@/config/nav";
import { toPersianDigits } from "@/lib/format/digits";
import { toJalali } from "@/lib/date/jalali";
import { Container } from "@/components/ui/Container";
import { Logo } from "./Logo";

const LINKS = [
  { href: "/tools", label: "ابزارهای ملکی" },
  { href: "/faq", label: "سوالات متداول" },
  { href: "/terms", label: "قوانین و مقررات" },
  { href: "/privacy", label: "حریم خصوصی" },
  { href: "/about", label: "درباره ما" },
  { href: "/contact", label: "تماس با ما" },
];

export function SiteFooter() {
  const year = toPersianDigits(toJalali(new Date()).year);
  return (
    <footer className="mt-16 bg-brown-800 text-on-brand-2">
      <Container className="flex flex-col gap-8 py-10 md:flex-row md:items-start md:justify-between">
        <div className="flex max-w-sm flex-col gap-3">
          <Logo light />
          <p className="text-sm leading-7">{SITE.description}</p>
        </div>
        <nav aria-label="پیوندهای پایین صفحه">
          <ul className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm">
            {LINKS.map((l) => (
              <li key={l.href}><Link href={l.href} className="hover:text-on-brand">{l.label}</Link></li>
            ))}
          </ul>
        </nav>
      </Container>
      <div className="border-t border-cream-50/10 py-4 text-center text-xs text-on-brand-2/80">
        © {year} {SITE.name} — تمام حقوق محفوظ است.
      </div>
    </footer>
  );
}
