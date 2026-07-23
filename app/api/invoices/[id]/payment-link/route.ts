import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getInvoiceDocumentData } from "@/lib/invoice-data";
import { getRazorpayClient } from "@/lib/razorpay/client";

export const runtime = "nodejs";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const data = await getInvoiceDocumentData(supabase, id);
  if (!data) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  if (data.invoice.status === "draft") {
    return NextResponse.json({ error: "Finalize the invoice first." }, { status: 400 });
  }

  const balanceDue = Number(data.invoice.grand_total) - Number(data.invoice.amount_paid);
  if (balanceDue <= 0) return NextResponse.json({ error: "Invoice is already fully paid." }, { status: 400 });

  try {
    const razorpay = getRazorpayClient();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    const link = await razorpay.paymentLink.create({
      amount: Math.round(balanceDue * 100),
      currency: "INR",
      accept_partial: false,
      description: `Invoice ${data.invoice.invoice_number}`,
      customer: {
        name: data.customer.name,
        email: data.customer.email || undefined,
        contact: data.customer.phone || undefined,
      },
      notify: { sms: false, email: false },
      reminder_enable: false,
      notes: { invoice_id: data.invoice.id },
      callback_url: `${appUrl}/pay/${data.invoice.id}`,
      callback_method: "get",
    });

    await supabase
      .from("invoices")
      .update({ razorpay_payment_link_id: link.id, razorpay_payment_link_url: link.short_url })
      .eq("id", id);

    return NextResponse.json({ url: link.short_url });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed to create payment link" }, { status: 500 });
  }
}
