/** اجرا: npm run check:env  (env را از .env.local یا محیط می‌خواند؛ خروجی غیرصفر اگر خطا باشد) */
import { checkProductionEnv } from "../src/lib/env-check";

const issues = checkProductionEnv(process.env);
for (const i of issues) console.log(`${i.level === "error" ? "✗ خطا " : "! هشدار"}  ${i.key}: ${i.message}`);
const errors = issues.filter((i) => i.level === "error").length;
console.log(errors ? `\n${errors} خطا — استقرار انجام نشود.` : "\nپیکربندی بدون خطای بحرانی است.");
process.exit(errors ? 1 : 0);
