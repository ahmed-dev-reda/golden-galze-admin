import { Suspense } from "react";
import { connection } from "next/server";
import { Skeleton } from "@/components/ui/skeleton";
import ChangeEmailForm from "@/components/forms/change-email-form";
import ChangePasswordForm from "@/components/forms/change-password-form";
import StoreSettingsForm from "@/components/forms/store-settings-form";
import { requireAdmin } from "@/lib/auth/admin";
import { getAdminStoreSettings } from "@/lib/data/store-settings";

export default function StoreSettingsPage() {
  return (
    <Suspense fallback={<StoreSettingsSkeleton />}>
      <AdminStoreSettingsPage />
    </Suspense>
  );
}

async function AdminStoreSettingsPage() {
  await connection();
  const user = await requireAdmin();
  const settings = await getAdminStoreSettings();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl">إعدادات المتجر</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          إدارة نصوص الصفحة الرئيسية والتواصل والدفع والتوصيل وإتاحة استقبال الطلبات.
        </p>
      </div>
      <StoreSettingsForm initialSettings={settings} />
      <ChangeEmailForm currentEmail={user.email ?? ""} />
      <ChangePasswordForm />
    </div>
  );
}

function StoreSettingsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-4 w-72" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-[32rem] rounded-xl" />
        <Skeleton className="h-[32rem] rounded-xl" />
      </div>
    </div>
  );
}
