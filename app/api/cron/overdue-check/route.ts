import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { isAuthorizedCronRequest } from "@/lib/cron-auth";

export const runtime = "nodejs";

/** Flips Sent/Partially Paid invoices past their due date to Overdue. Intended to be hit by a daily Render cron job. */
export async function POST(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createServiceClient();
  const today = new Date().toISOString().slice(0, 10);

  const { data, error } = await supabase
    .from("invoices")
    .update({ status: "overdue" })
    .in("status", ["sent", "partially_paid"])
    .not("due_date", "is", null)
    .lt("due_date", today)
    .select("id");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true, updated: data?.length ?? 0 });
}
