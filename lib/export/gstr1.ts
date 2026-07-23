import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export interface Gstr1InvoiceRow {
  invoiceNumber: string;
  issueDate: string;
  customerName: string;
  customerGstin: string | null;
  placeOfSupply: string | null;
  isInterstate: boolean;
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
}

export interface Gstr1RateSummary {
  gstRate: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
}

export interface Gstr1Report {
  from: string;
  to: string;
  invoices: Gstr1InvoiceRow[];
  rateSummary: Gstr1RateSummary[];
  totals: { taxableValue: number; cgst: number; sgst: number; igst: number; total: number };
}

/** Builds a GSTR-1-style report (grouped by tax rate and by customer/invoice) for finalized invoices issued within [from, to]. */
export async function getGstr1Report(
  supabase: SupabaseClient<Database>,
  businessId: string,
  from: string,
  to: string,
): Promise<Gstr1Report> {
  const { data: invoices } = await supabase
    .from("invoices")
    .select("*, customer:customers(name, gstin)")
    .eq("business_id", businessId)
    .neq("status", "draft")
    .gte("issue_date", from)
    .lte("issue_date", to)
    .order("issue_date");

  const invoiceRows: Gstr1InvoiceRow[] = (invoices ?? []).map((inv) => {
    const customer = (inv as unknown as { customer: { name: string; gstin: string | null } | null }).customer;
    return {
      invoiceNumber: inv.invoice_number ?? "",
      issueDate: inv.issue_date,
      customerName: customer?.name ?? "",
      customerGstin: customer?.gstin ?? null,
      placeOfSupply: inv.place_of_supply,
      isInterstate: inv.is_interstate,
      taxableValue: Number(inv.subtotal),
      cgst: Number(inv.cgst_total),
      sgst: Number(inv.sgst_total),
      igst: Number(inv.igst_total),
      total: Number(inv.grand_total),
    };
  });

  const invoiceIds = (invoices ?? []).map((i) => i.id);
  const rateMap = new Map<number, Gstr1RateSummary>();

  if (invoiceIds.length > 0) {
    const { data: lineItems } = await supabase
      .from("invoice_line_items")
      .select("gst_rate, taxable_value, cgst, sgst, igst, line_total")
      .in("invoice_id", invoiceIds);

    for (const line of lineItems ?? []) {
      const rate = Number(line.gst_rate);
      const existing = rateMap.get(rate) ?? { gstRate: rate, taxableValue: 0, cgst: 0, sgst: 0, igst: 0, total: 0 };
      existing.taxableValue += Number(line.taxable_value);
      existing.cgst += Number(line.cgst);
      existing.sgst += Number(line.sgst);
      existing.igst += Number(line.igst);
      existing.total += Number(line.line_total);
      rateMap.set(rate, existing);
    }
  }

  const rateSummary = Array.from(rateMap.values()).sort((a, b) => a.gstRate - b.gstRate);

  const totals = invoiceRows.reduce(
    (acc, row) => ({
      taxableValue: acc.taxableValue + row.taxableValue,
      cgst: acc.cgst + row.cgst,
      sgst: acc.sgst + row.sgst,
      igst: acc.igst + row.igst,
      total: acc.total + row.total,
    }),
    { taxableValue: 0, cgst: 0, sgst: 0, igst: 0, total: 0 },
  );

  return { from, to, invoices: invoiceRows, rateSummary, totals };
}
