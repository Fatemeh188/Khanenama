import type { IconName } from "@/components/ui/Icon";

export interface NavItem { href: string; label: string; icon: IconName }

/** منوی اصلی سایت — مطابق ترتیب تصویر مرجع صفحه‌ی اصلی */
export const MAIN_NAV: NavItem[] = [
  { href: "/", label: "صفحه اصلی", icon: "home" },
  { href: "/buy", label: "خرید ملک", icon: "pin" },
  { href: "/rent", label: "اجاره ملک", icon: "home" },
  { href: "/map", label: "نقشه", icon: "pin" },
  { href: "/agents", label: "مشاوران املاک", icon: "user" },
  { href: "/market", label: "تحلیل بازار", icon: "chart" },
  { href: "/price-check", label: "بررسی قیمت", icon: "shield" },
  { href: "/about", label: "درباره ما", icon: "search" },
  { href: "/contact", label: "تماس با ما", icon: "phone" },
];

export const SITE = {
  name: "خانه‌نما",
  tagline: "انتخاب آگاهانه، خانه مطمئن",
  description: "پلتفرم فارسی خرید، اجاره و بررسی منصفانه بودن قیمت ملک",
} as const;
