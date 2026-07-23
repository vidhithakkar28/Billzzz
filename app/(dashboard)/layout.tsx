import type { ReactNode } from "react";
import { DashboardNav } from "@/components/dashboard-nav";
import { getCurrentBusiness } from "@/lib/current-business";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const business = await getCurrentBusiness();

  return (
    <div className="flex min-h-screen bg-slate-50">
      <DashboardNav email={user.email ?? ""} businessName={business?.name ?? null} />
      <main className="flex-1 p-6 lg:p-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
