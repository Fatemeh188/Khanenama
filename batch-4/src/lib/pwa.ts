/** تشخیص روش نصب PWA بر اساس مرورگر. خالص و قابل تست. */
export type InstallPlatform = "installed" | "ios-safari" | "ios-other" | "prompt" | "unsupported";

export function detectInstallPlatform(ua: string, opts: { standalone: boolean; hasPrompt: boolean }): InstallPlatform {
  if (opts.standalone) return "installed";
  const ios = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && /Mobile/.test(ua));
  if (ios) {
    // در iOS فقط Safari «افزودن به صفحه‌ی اصلی» دارد (کروم/فایرفاکس iOS هم از موتور WebKit‌اند ولی منوی خودشان را دارند)
    const other = /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
    return other ? "ios-other" : "ios-safari";
  }
  return opts.hasPrompt ? "prompt" : "unsupported";
}
