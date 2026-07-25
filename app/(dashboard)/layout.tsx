import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { DashboardNav } from "@/components/dashboard-nav";
import { getCurrentBusiness } from "@/lib/current-business";
import { createClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/admin";
import { hasActiveAccess } from "@/lib/subscription";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const business = await getCurrentBusiness();

  // Admin's own account is exempt so a status bug can never lock the
  // operator out of their own tool. A business with no profile yet hasn't
  // started a trial in earnest, so it's also exempt until they complete it.
  if (business && !isAdminEmail(user.email) && !hasActiveAccess(business.access_until)) {
    redirect("/subscription-expired");
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <DashboardNav email={user.email ?? ""} businessName={business?.name ?? null} isAdmin={isAdminEmail(user.email)} />
      <main className="flex-1 p-6 lg:p-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
