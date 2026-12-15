import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { Card } from "@/components/ui/Card";
import { LoginForm } from "@/components/auth/LoginForm";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { authConfigError } from "@/modules/auth/container";
import { getCurrentUser } from "@/modules/auth/current-user";

export const metadata: Metadata = { title: "ورود / ثبت‌نام", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = (await searchParams).next;
  const next = safeRedirectPath(typeof raw === "string" ? raw : undefined);
  if (await getCurrentUser()) redirect(next);
  const unavailable = authConfigError();

  return (
    <Container className="flex justify-center py-12 sm:py-16">
      <Card className="flex w-full max-w-md flex-col gap-5 p-6 sm:p-8">
        <div>
          <h1 className="text-xl font-extrabold">ورود / ثبت‌نام</h1>
          <p className="mt-2 text-sm leading-7 text-ink-800/80">با شماره موبایل وارد شوید. اگر حساب ندارید، همین‌جا ساخته می‌شود.</p>
        </div>
        {unavailable ? (
          <p role="alert" className="rounded-[var(--radius-control)] bg-danger-600/10 p-4 text-sm leading-7 text-danger-600">
            ورود در حال حاضر در دسترس نیست. (برای مدیر سایت: {unavailable})
          </p>
        ) : (
          <LoginForm next={next} />
        )}
        <p className="text-xs leading-6 text-ink-500">با ورود، <a href="/terms" className="underline">قوانین</a> و <a href="/privacy" className="underline">حریم خصوصی</a> را می‌پذیرید.</p>
      </Card>
    </Container>
  );
}
