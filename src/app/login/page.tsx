import { LockKeyhole } from "lucide-react";
import { Suspense } from "react";

import LoginForm from "@/components/forms/login-form";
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
          <LoginForm
            errorMessage={
              error
                ? error === "unauthorized"
                  ? "هذا الحساب غير مصرح له بالدخول."
                  : "البريد الإلكتروني أو كلمة المرور غير صحيحة."
                : undefined
            }
          />
        </CardContent>
      </Card>
    </main>
  );
}
