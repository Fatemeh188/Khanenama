import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import type { StorageProvider } from "./types";

/**
 * Cloudflare R2 (سازگار با S3). Bucket باید عمومی باشد (یا دامنه‌ی سفارشی R2_PUBLIC_URL) تا تصاویر آگهی نمایش داده شوند.
 * ⚠️ در محیط ساخت اجرا نشده؛ با Bucket واقعی تأیید شود.
 */
export class R2Storage implements StorageProvider {
  private readonly client: S3Client;
  constructor(private readonly cfg: { accountId: string; accessKeyId: string; secretAccessKey: string; bucket: string; publicUrl: string }) {
    this.client = new S3Client({
      region: "auto",
      endpoint: `https://${cfg.accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId: cfg.accessKeyId, secretAccessKey: cfg.secretAccessKey },
    });
  }
  async put(key: string, data: Buffer, contentType: string) {
    await this.client.send(new PutObjectCommand({ Bucket: this.cfg.bucket, Key: key, Body: data, ContentType: contentType, CacheControl: "public, max-age=31536000, immutable" }));
  }
  async delete(key: string) {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.cfg.bucket, Key: key }));
  }
  urlFor(key: string) { return `${this.cfg.publicUrl.replace(/\/$/, "")}/${key}`; }
}
