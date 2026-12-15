import type { SmsProvider } from "./types";

/** پیامک ساختگی: پیام‌ها را نگه می‌دارد (برای تست) و در توسعه در کنسول چاپ می‌کند. هیچ پیامکی ارسال نمی‌شود. */
export class MockSmsProvider implements SmsProvider {
  readonly outbox: Array<{ phone: string; message: string }> = [];
  constructor(private readonly logToConsole = false) {}
  async send(phone: string, message: string) {
    this.outbox.push({ phone, message });
    if (this.logToConsole) console.info(`[MOCK SMS → ${phone}] ${message.replace(/\n/g, " ")}`);
  }
  lastCode(): string | null {
    const m = this.outbox.at(-1)?.message.match(/(\d{6})/);
    return m ? (m[1] as string) : null;
  }
}
