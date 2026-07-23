import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { verifyRazorpaySignature } from "@/lib/razorpay/verify-webhook";
import type { InvoiceStatus } from "@/types/database";

export const runtime = "nodejs";

interface RazorpayPaymentLinkPaidPayload {
  event: string;
  payload: {
    payment_link?: { entity?: { id?: string } };
    payment?: { entity?: { id?: string; amount?: number } };
  };
}

export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Webhook not configured" }, { status: 500 });

  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");
  if (!signature || !verifyRazorpaySignature(rawBody, signature, secret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const body = JSON.parse(rawBody) as RazorpayPaymentLinkPaidPayload;

  if (body.event !== "payment_link.paid") {
    return NextResponse.json({ ok: true, ignored: body.event });
  }

  const paymentLinkId = body.payload.payment_link?.entity?.id;
  const paymentId = body.payload.payment?.entity?.id;
  const amountPaise = body.payload.payment?.entity?.amount;

  if (!paymentLinkId || !paymentId || !amountPaise) {
    return NextResponse.json({ error: "Malformed payload" }, { status: 400 });
  }

  const supabase = createServiceClient();

  const { data: invoice } = await supabase
    .from("invoices")
    .select("id, grand_total, amount_paid")
    .eq("razorpay_payment_link_id", paymentLinkId)
    .maybeSingle();

  if (!invoice) return NextResponse.json({ error: "Invoice not found for payment link" }, { status: 404 });

  const { data: existingPayment } = await supabase
    .from("payments")
    .select("id")
    .eq("razorpay_payment_id", paymentId)
    .maybeSingle();
  if (existingPayment) return NextResponse.json({ ok: true, duplicate: true });

  const amount = amountPaise / 100;

  await supabase.from("payments").insert({
    invoice_id: invoice.id,
    amount,
    method: "razorpay",
    razorpay_payment_id: paymentId,
    paid_on: new Date().toISOString().slice(0, 10),
  });

  const newAmountPaid = Number(invoice.amount_paid) + amount;
  const newStatus: InvoiceStatus = newAmountPaid >= Number(invoice.grand_total) ? "paid" : "partially_paid";

  await supabase.from("invoices").update({ amount_paid: newAmountPaid, status: newStatus }).eq("id", invoice.id);

  return NextResponse.json({ ok: true });
}
