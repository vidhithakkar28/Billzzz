import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Business } from "@/types/database";

/** Fetches the logged-in user's business profile, or null if not created yet. */
export async function getCurrentBusiness(): Promise<Business | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data } = await supabase.from("businesses").select("*").eq("id", user.id).maybeSingle();
  return data;
}

/** Same as getCurrentBusiness but redirects to the setup form if the profile is missing. Use on every page that needs a complete business profile (everything except the profile-setup page itself). */
export async function requireBusiness(): Promise<Business> {
  const business = await getCurrentBusiness();
  if (!business) redirect("/settings/business-profile");
  return business;
}
