import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { logout } from "@/app/actions/auth";

export default function LogoutButton() {
  return (
    <form action={logout}>
      <Button variant="ghost" type="submit">
        <LogOut className="ml-2 size-4" />
        تسجيل الخروج
      </Button>
    </form>
  );
}
