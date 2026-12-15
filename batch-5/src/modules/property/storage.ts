import { promises as fs } from "node:fs";
import path from "node:path";
import type { StorageProvider } from "./types";

/** فایل‌ها را در `public/uploads` می‌نویسد (فقط توسعه‌ی محلی). روی Vercel فایل‌سیستم فقط‌خواندنی است → R2 لازم. */
export class LocalStorage implements StorageProvider {
  constructor(private readonly dir = path.join(process.cwd(), "public", "uploads")) {}
  private resolve(key: string) {
    const full = path.resolve(this.dir, key);
    if (!full.startsWith(path.resolve(this.dir) + path.sep)) throw new Error("invalid key"); // ضد Path Traversal
    return full;
  }
  async put(key: string, data: Buffer) {
    const full = this.resolve(key);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, data);
  }
  async delete(key: string) { await fs.rm(this.resolve(key), { force: true }); }
  urlFor(key: string) { return `/uploads/${key}`; }
}
