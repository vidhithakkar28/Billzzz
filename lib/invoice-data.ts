import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Business, Customer, Invoice, InvoiceLineItem } from "@/types/database";

export interface InvoiceDocumentData {
  invoice: Invoice;
  business: Business;
  customer: Customer;
  lines: InvoiceLineItem[];
}

/** Loads everything needed to render a PDF or email for one invoice. Relies on the caller's Supabase client for RLS scoping (or a service client for trusted server contexts). */
export async function getInvoiceDocumentData(
  supabase: SupabaseClient<Database>,
  invoiceId: string,
): Promise<InvoiceDocumentData | null> {
  const { data: invoice } = await supabase.from("invoices").select("*").eq("id", invoiceId).maybeSingle();
  if (!invoice) return null;

  const [{ data: business }, { data: customer }, { data: lines }] = await Promise.all([
    supabase.from("businesses").select("*").eq("id", invoice.business_id).single(),
    supabase.from("customers").select("*").eq("id", invoice.customer_id).single(),
    supabase.from("invoice_line_items").select("*").eq("invoice_id", invoiceId).order("sort_order"),
  ]);

  if (!business || !customer) return null;

  return { invoice, business, customer, lines: lines ?? [] };
}
