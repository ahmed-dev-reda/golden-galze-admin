import type { ReactNode } from "react";
import { Suspense } from "react";

import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/app-sidebar";

import AppHeader from "@/components/layout/app-header";
import { requireAdmin } from "@/lib/auth/admin";
import { connection } from "next/server";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div
          dir="rtl"
          className="flex min-h-svh items-center justify-center text-sm text-muted-foreground"
        >
          جارٍ التحقق من صلاحية الدخول...
        </div>
      }
    >
      <AdminDashboard>{children}</AdminDashboard>
    </Suspense>
  );
}

async function AdminDashboard({ children }: { children: ReactNode }) {
  await connection();
  await requireAdmin();

  return (
    <SidebarProvider dir="rtl">
      <AppSidebar />

      <main className="min-h-svh min-w-0 flex-1 bg-background ">
        <AppHeader />

        <div className="p-4 md:p-6">{children}</div>
      </main>
    </SidebarProvider>
  );
}
