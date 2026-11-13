import "server-only";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export async function requireAdmin() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const adminUserId = process.env.ADMIN_USER_ID;
  if (!adminUserId) {
    console.error("ADMIN_USER_ID is not configured.");
    redirect("/login?error=unauthorized");
  }

  if (user.id !== adminUserId) {
    redirect("/login?error=unauthorized");
  }

  return user;
}
