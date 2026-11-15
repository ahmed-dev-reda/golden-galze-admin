import { LockKeyhole } from "lucide-react";
import { Suspense } from "react";

import LoginSubmitButton from "@/components/login-submit-button";
import { Input } from "@/components/ui/input";
import { login } from "./actions";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  return (
    <Suspense
      fallback={
        <main
          className="flex min-h-screen items-center justify-center bg-muted/40 p-4"
          dir="rtl"
        >
          <p className="text-sm text-muted-foreground">جارٍ تحميل الصفحة...</p>
        </main>
      }
    >
      <LoginPageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginPageContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const { error } = await searchParams;

  return (
    <main
      className="flex min-h-screen items-center justify-center bg-muted/40 p-4"
      dir="rtl"
    >
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-3 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <LockKeyhole className="size-6" />
          </div>

          <h1 className="font-heading text-2xl leading-normal font-medium">
            تسجيل دخول الأدمن
          </h1>

          <CardDescription>سجل دخولك لإدارة متجر Golden Glaze</CardDescription>
        </CardHeader>

        <CardContent>
          <form action={login} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium">
                البريد الإلكتروني
              </label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="admin@example.com"
                autoComplete="username"
                required
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium">
                كلمة المرور
              </label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="أدخل كلمة المرور"
                autoComplete="current-password"
                required
              />
            </div>

            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error === "unauthorized"
                  ? "هذا الحساب غير مصرح له بالدخول."
                  : "البريد الإلكتروني أو كلمة المرور غير صحيحة."}
              </p>
            )}

            <LoginSubmitButton />
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
