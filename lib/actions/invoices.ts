"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { calculateInvoice, type LineItemInput } from "@/lib/gst/calculate";
import { nextRecurrenceDate } from "@/lib/recurrence";
import type { InvoiceStatus, PaymentMethod, RecurrenceInterval } from "@/types/database";

export interface InvoiceActionState {
  error?: string;
  invoiceId?: string;
}

interface RawLineItem {
  itemId?: string | null;
  description: string;
  hsnSacCode: string;
  quantity: number;
  rate: number;
  gstRate: number;
  unit?: string;
}

function parseLineItems(raw: string): LineItemInput[] {
  let parsed: RawLineItem[];
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Invalid line items payload.");
  }
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error("Add at least one line item.");
  }
  return parsed.map((line) => ({
    itemId: line.itemId ?? undefined,
    description: String(line.description || "").trim(),
    hsnSacCode: String(line.hsnSacCode || "").trim(),
    quantity: Number(line.quantity),
    rate: Number(line.rate),
    gstRate: Number(line.gstRate),
    unit: String(line.unit || "unit").trim() || "unit",
  }));
}

export async function saveInvoiceDraft(
  invoiceId: string | null,
  _prevState: InvoiceActionState,
  formData: FormData,
): Promise<InvoiceActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const customerId = String(formData.get("customer_id") || "");
  const dueDate = String(formData.get("due_date") || "") || null;
  const notes = String(formData.get("notes") || "").trim() || null;
  const lineItemsRaw = String(formData.get("line_items") || "[]");
  const isRecurring = formData.get("is_recurring") === "on";
  const recurrenceInterval = isRecurring
    ? (String(formData.get("recurrence_interval") || "monthly") as RecurrenceInterval)
    : null;

  if (!customerId) return { error: "Select a customer." };

  let lineItems: LineItemInput[];
  try {
    lineItems = parseLineItems(lineItemsRaw);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Invalid line items." };
  }

  const [{ data: business }, { data: customer }] = await Promise.all([
    supabase.from("businesses").select("state_code").eq("id", user.id).single(),
    supabase.from("customers").select("state_code").eq("id", customerId).single(),
  ]);

  if (!business) return { error: "Complete your business profile first." };
  if (!customer) return { error: "Customer not found." };

  let calc;
  try {
    calc = calculateInvoice({
      businessStateCode: business.state_code,
      customerStateCode: customer.state_code,
      lineItems,
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not calculate GST for these line items." };
  }

  const invoicePayload = {
    business_id: user.id,
    customer_id: customerId,
    due_date: dueDate,
    notes,
    place_of_supply: calc.placeOfSupply,
    is_interstate: calc.isInterstate,
    subtotal: calc.subtotal,
    cgst_total: calc.cgstTotal,
    sgst_total: calc.sgstTotal,
    igst_total: calc.igstTotal,
    grand_total: calc.grandTotal,
    is_recurring: isRecurring,
    recurrence_interval: recurrenceInterval,
  };

  let resolvedInvoiceId = invoiceId;

  if (resolvedInvoiceId) {
    const { error } = await supabase.from("invoices").update(invoicePayload).eq("id", resolvedInvoiceId).eq("status", "draft");
    if (error) return { error: error.message };
    await supabase.from("invoice_line_items").delete().eq("invoice_id", resolvedInvoiceId);
  } else {
    const { data: created, error } = await supabase
      .from("invoices")
      .insert({ ...invoicePayload, status: "draft" as InvoiceStatus })
      .select("id")
      .single();
    if (error || !created) return { error: error?.message || "Could not create invoice." };
    resolvedInvoiceId = created.id;
  }

  const lineRows = calc.lines.map((line, index) => ({
    invoice_id: resolvedInvoiceId!,
    item_id: line.itemId || null,
    description: line.description,
    hsn_sac_code: line.hsnSacCode,
    unit: line.unit || "unit",
    quantity: line.quantity,
    rate: line.rate,
    gst_rate: line.gstRate,
    taxable_value: line.taxableValue,
    cgst: line.cgst,
    sgst: line.sgst,
    igst: line.igst,
    line_total: line.lineTotal,
    sort_order: index,
  }));

  const { error: lineError } = await supabase.from("invoice_line_items").insert(lineRows);
  if (lineError) return { error: lineError.message };

  revalidatePath("/invoices");
  revalidatePath(`/invoices/${resolvedInvoiceId}`);
  redirect(`/invoices/${resolvedInvoiceId}`);
}

export async function finalizeInvoice(invoiceId: string): Promise<void> {
  "use server";
  const supabase = await createClient();

  const { data: invoiceNumber, error: rpcError } = await supabase.rpc("next_invoice_number");
  if (rpcError || !invoiceNumber) {
    throw new Error(rpcError?.message || "Could not generate invoice number.");
  }

  const { data: draft } = await supabase
    .from("invoices")
    .select("is_recurring, recurrence_interval, issue_date")
    .eq("id", invoiceId)
    .single();

  const nextRecurrence =
    draft?.is_recurring && draft.recurrence_interval
      ? nextRecurrenceDate(new Date(draft.issue_date), draft.recurrence_interval as RecurrenceInterval)
          .toISOString()
          .slice(0, 10)
      : null;

  const { error } = await supabase
    .from("invoices")
    .update({
      invoice_number: invoiceNumber,
      status: "sent",
      sent_at: new Date().toISOString(),
      next_recurrence_date: nextRecurrence,
    })
    .eq("id", invoiceId)
    .eq("status", "draft");

  if (error) throw new Error(error.message);

  revalidatePath("/invoices");
  revalidatePath(`/invoices/${invoiceId}`);
  redirect(`/invoices/${invoiceId}`);
}

export async function deleteInvoice(invoiceId: string) {
  "use server";
  const supabase = await createClient();
  await supabase.from("invoices").delete().eq("id", invoiceId).eq("status", "draft");
  revalidatePath("/invoices");
  redirect("/invoices");
}

export interface RecordPaymentState {
  error?: string;
}

export async function recordPayment(
  invoiceId: string,
  _prevState: RecordPaymentState,
  formData: FormData,
): Promise<RecordPaymentState> {
  const supabase = await createClient();

  const amount = Number(formData.get("amount"));
  const method = String(formData.get("method") || "cash") as PaymentMethod;
  const paidOn = String(formData.get("paid_on") || "") || new Date().toISOString().slice(0, 10);
  const notes = String(formData.get("notes") || "").trim() || null;

  if (!Number.isFinite(amount) || amount <= 0) return { error: "Amount must be greater than zero." };

  const { data: invoice } = await supabase
    .from("invoices")
    .select("grand_total, amount_paid")
    .eq("id", invoiceId)
    .single();
  if (!invoice) return { error: "Invoice not found." };

  const { error: paymentError } = await supabase.from("payments").insert({
    invoice_id: invoiceId,
    amount,
    method,
    paid_on: paidOn,
    notes,
  });
  if (paymentError) return { error: paymentError.message };

  const newAmountPaid = Number(invoice.amount_paid) + amount;
  const newStatus: InvoiceStatus = newAmountPaid >= Number(invoice.grand_total) ? "paid" : "partially_paid";

  const { error: updateError } = await supabase
    .from("invoices")
    .update({ amount_paid: newAmountPaid, status: newStatus })
    .eq("id", invoiceId);
  if (updateError) return { error: updateError.message };

  revalidatePath(`/invoices/${invoiceId}`);
  revalidatePath("/invoices");
  revalidatePath("/dashboard");
  return {};
}
