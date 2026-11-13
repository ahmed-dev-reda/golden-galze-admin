import type { ReactNode } from "react";

import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/app-sidebar";

import AppHeader from "@/components/layout/app-header";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider dir="rtl">
      <AppSidebar />

      <main className="min-h-svh min-w-0 flex-1 bg-background">
        <AppHeader />

        <div className="p-4 md:p-6">{children}</div>
      </main>
    </SidebarProvider>
  );
}
