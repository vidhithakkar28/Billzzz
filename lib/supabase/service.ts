import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/**
 * Service-role client that bypasses RLS. Only for trusted server contexts with
 * no logged-in user: the cron routes (verify a shared secret) and the public
 * UPI QR route (scoped by invoice UUID, same access model as /pay). Never
 * import this in user-facing request paths.
 */
export function createServiceClient() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}
