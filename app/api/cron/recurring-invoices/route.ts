import { NextResponse } from "next/server";
import { differenceInCalendarDays, addDays } from "date-fns";
import { createServiceClient } from "@/lib/supabase/service";
import { isAuthorizedCronRequest } from "@/lib/cron-auth";
import { nextRecurrenceDate } from "@/lib/recurrence";
import type { RecurrenceInterval } from "@/types/database";

export const runtime = "nodejs";

/** Clones due recurring invoice templates into new draft invoices for review, and advances each template's next_recurrence_date. Hit daily by Vercel Cron (GET) or an external scheduler (POST). */
async function handler(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createServiceClient();
  const today = new Date().toISOString().slice(0, 10);

  const { data: dueTemplates } = await supabase
    .from("invoices")
    .select("*")
    .eq("is_recurring", true)
    .neq("status", "draft")
    .not("next_recurrence_date", "is", null)
    .lte("next_recurrence_date", today);

  let createdCount = 0;

  for (const template of dueTemplates ?? []) {
    const { data: lines } = await supabase
      .from("invoice_line_items")
      .select("*")
      .eq("invoice_id", template.id)
      .order("sort_order");

    const dueOffsetDays = template.due_date
      ? differenceInCalendarDays(new Date(template.due_date), new Date(template.issue_date))
      : null;
    const newDueDate = dueOffsetDays !== null ? addDays(new Date(today), dueOffsetDays).toISOString().slice(0, 10) : null;

    const { data: created, error: createError } = await supabase
      .from("invoices")
      .insert({
        business_id: template.business_id,
        customer_id: template.customer_id,
        status: "draft",
        issue_date: today,
        due_date: newDueDate,
        place_of_supply: template.place_of_supply,
        is_interstate: template.is_interstate,
        notes: template.notes,
        subtotal: template.subtotal,
        cgst_total: template.cgst_total,
        sgst_total: template.sgst_total,
        igst_total: template.igst_total,
        grand_total: template.grand_total,
        is_recurring: false,
      })
      .select("id")
      .single();

    if (createError || !created) continue;

    if (lines && lines.length > 0) {
      await supabase.from("invoice_line_items").insert(
        lines.map((line) => ({
          invoice_id: created.id,
          item_id: line.item_id,
          description: line.description,
          hsn_sac_code: line.hsn_sac_code,
          quantity: line.quantity,
          rate: line.rate,
          gst_rate: line.gst_rate,
          taxable_value: line.taxable_value,
          cgst: line.cgst,
          sgst: line.sgst,
          igst: line.igst,
          line_total: line.line_total,
          sort_order: line.sort_order,
        })),
      );
    }

    await supabase
      .from("invoices")
      .update({
        next_recurrence_date: nextRecurrenceDate(new Date(today), template.recurrence_interval as RecurrenceInterval)
          .toISOString()
          .slice(0, 10),
      })
      .eq("id", template.id);

    createdCount++;
  }

  return NextResponse.json({ ok: true, created: createdCount });
}

export { handler as GET, handler as POST };
