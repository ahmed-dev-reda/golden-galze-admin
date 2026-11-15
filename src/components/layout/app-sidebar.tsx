import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@/components/ui/sidebar";
import SidebarItems from "./sidebar-items";
import { Button } from "../ui/button";
import { LogOut } from "lucide-react";
import { logout } from "@/app/actions/auth";

export function AppSidebar() {
  return (
    <Sidebar side="right">
      <SidebarHeader className="mt-5">
        <h2 className="w-fit mx-auto text-center text-lg font-semibold">
          لوحة ادارة متجر <br />
          <span className="text-sm text-muted-foreground w-fit">
            Golden Glaze
          </span>
        </h2>
      </SidebarHeader>
      <SidebarContent>
        <SidebarItems />
      </SidebarContent>
      <SidebarFooter className="flex flex-col gap-2 p-3">
        <form action={logout}>
          <Button variant="ghost" type="submit">
            <LogOut className="ml-2 size-4" />
            تسجيل الخروج
          </Button>
        </form>
      </SidebarFooter>
    </Sidebar>
  );
}
