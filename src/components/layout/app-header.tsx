import { SidebarTrigger } from "@/components/ui/sidebar";

import ThemeToggle from "../them-toggle";

export default function AppHeader() {
  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b bg-background/95 px-4 backdrop-blur md:px-6">
      {/* Right Side */}
      <div className="flex items-center gap-3">
        <SidebarTrigger />

        <div className="hidden sm:block">
          <h1 className="text-base font-semibold">مرحباً، بشمهندس يحي 👋</h1>
          <p className="text-xs text-muted-foreground">
            نتمنى لك يوماً مليئاً بالإنجازات
          </p>
        </div>
      </div>

      {/* Left Side */}
      <div className="flex items-center gap-2">
        <ThemeToggle />
      </div>
    </header>
  );
}
