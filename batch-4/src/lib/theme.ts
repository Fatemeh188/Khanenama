export type ThemePref = "light" | "dark" | "system";
export const THEME_KEY = "kh-theme";

export function resolveTheme(pref: ThemePref, systemDark: boolean): "light" | "dark" {
  return pref === "system" ? (systemDark ? "dark" : "light") : pref;
}
export function isThemePref(v: unknown): v is ThemePref { return v === "light" || v === "dark" || v === "system"; }
export function nextPref(p: ThemePref): ThemePref { return p === "light" ? "dark" : p === "dark" ? "system" : "light"; }

/** اسکریپت درون‌خطی کوچک پیش از رندر (جلوگیری از چشمک): ترجیح ذخیره‌شده یا سیستم را روی <html> می‌گذارد. بدون ورودی کاربر. */
export const THEME_INIT_SCRIPT = `(function(){try{var p=localStorage.getItem("${THEME_KEY}");var d=p==="dark"||((p!=="light")&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.setAttribute("data-theme",d?"dark":"light");}catch(e){document.documentElement.setAttribute("data-theme","light");}})();`;
