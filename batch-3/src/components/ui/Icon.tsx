import type { SVGProps } from "react";

/** آیکون‌های خطی سبک (۲۴×۲۴). برای جلوگیری از وابستگی اضافی، درون‌پروژه‌ای هستند. */
const PATHS = {
  home: "M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10M10 19.5v-5h4v5",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 4.5 4.5",
  heart: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.600-7 10-7 10Z",
  chat: "M4 5h16v11H9l-5 4V5Z",
  bell: "M6 17V11a6 6 0 1 1 12 0v6l1.500 2h-15L6 17Zm4 4h4",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0",
  moon: "M20 14.500A8 8 0 0 1 9.500 4 8 8 0 1 0 20 14.500Z",
  monitor: "M3 5h18v11H3zM9 20h6m-3-4v4",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6 6 18",
  pin: "M12 21s-6-5.200-6-10a6 6 0 1 1 12 0c0 4.800-6 10-6 10Zm0-7.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z",
  bed: "M3 18V7m0 8h18v3M21 15v-3a3 3 0 0 0-3-3h-7v6M7 12.500a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3Z",
  area: "M4 4h16v16H4zM4 9h5V4M20 15h-5v5",
  floors: "M4 20V8l8-4 8 4v12M9 20v-5h6v5",
  star: "m12 3.500 2.600 5.400 5.900.8-4.300 4.100 1 5.800L12 16.800l-5.200 2.800 1-5.800L3.500 9.700l5.900-.8L12 3.500Z",
  phone: "M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z",
  arrowLeft: "M19 12H5m6-6-6 6 6 6",
  chevronDown: "m6 9 6 6 6-6",
  chevronUp: "m6 15 6-6 6 6",
  calendar: "M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Zm0 4h16M8 3v4m8-4v4",
  link: "M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1",
  shield: "M12 3 5 6v5c0 4.500 3 8 7 10 4-2 7-5.500 7-10V6l-7-3Zm-3 9 2.200 2.200L15.500 10",
  chart: "M4 20V4m0 16h16M8 16v-4m4 4V8m4 8v-6",
  filter: "M4 5h16l-6 7.500V19l-4 1v-7.500L4 5Z",
  sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0-13v2m0 14v2M3 12h2m14 0h2M5.600 5.600 7 7m10 10 1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400",
  arrowUp: "M12 19V5m-6 6 6-6 6 6",
} as const;

export type IconName = keyof typeof PATHS;

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  name: IconName;
  size?: number;
  /** آیکون را در RTL آینه می‌کند؛ فقط برای آیکون‌های غیرمتقارنِ ثابت (فلش‌های «بعدی» نیازی به آن ندارند، چون به چپ طراحی شده‌اند). */
  flipRtl?: boolean;
}

export function Icon({ name, size = 20, flipRtl = false, className = "", ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`${flipRtl ? "rtl:-scale-x-100" : ""} ${className}`}
      {...rest}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
