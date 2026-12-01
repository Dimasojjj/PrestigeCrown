import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createSupabaseAuthServer } from "../../../lib/supabase/auth-server";
import SelectedCollectionManager from "./SelectedCollectionManager";

export const instant = false;

export default async function SelectedCollectionAdminPage() {
  await connection();
  const authSupabase = await createSupabaseAuthServer();
  const { data: { user }, error } = await authSupabase.auth.getUser();
  const allowedAdmins = (process.env.ADMIN_EMAIL || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (error || !user?.email || !allowedAdmins.includes(user.email.toLowerCase())) {
    redirect("/admin/login");
  }

  return <SelectedCollectionManager />;
}
