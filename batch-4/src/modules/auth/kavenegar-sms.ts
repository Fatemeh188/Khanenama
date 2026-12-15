import type { SmsProvider } from "./types";

/**
 * ارسال پیامک با Kavenegar (REST). فقط با KAVENEGAR_API_KEY فعال می‌شود.
 * ⚠️ در این محیط با سرویس واقعی آزمایش نشد؛ فقط با fetch ساختگی تست شده است.
 * امنیت: کلید و متن پیام (حاوی کد ورود) هرگز در پیام خطا یا لاگ نمی‌آیند.
 */
export class KavenegarSmsProvider implements SmsProvider {
  constructor(
    private readonly apiKey: string,
    private readonly sender?: string,
    private readonly fetchImpl: typeof fetch = (...a) => fetch(...a),
    private readonly timeoutMs = 8000,
  ) {
    if (!apiKey) throw new Error("kavenegar: api key required");
  }

  async send(phone: string, message: string): Promise<void> {
    const body = new URLSearchParams({ receptor: phone.replace(/^\+98/, "0"), message });
    if (this.sender) body.set("sender", this.sender);
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), this.timeoutMs);
    try {
      const res = await this.fetchImpl(`https://api.kavenegar.com/v1/${encodeURIComponent(this.apiKey)}/sms/send.json`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
        signal: ac.signal,
      });
      const data = (await res.json().catch(() => null)) as { return?: { status?: number } } | null;
      if (!res.ok || data?.return?.status !== 200) throw new Error(`sms_failed:${data?.return?.status ?? res.status}`);
    } catch (e) {
      if (e instanceof Error && e.message.startsWith("sms_failed:")) throw e;
      throw new Error(ac.signal.aborted ? "sms_timeout" : "sms_network_error");
    } finally {
      clearTimeout(timer);
    }
  }
}
