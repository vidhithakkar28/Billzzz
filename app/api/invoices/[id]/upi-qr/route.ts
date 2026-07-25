import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { buildUpiUri } from "@/lib/upi";
import { generateUpiQrDataUrl } from "@/lib/upi-qr";

export const runtime = "nodejs";

// Public and unauthenticated on purpose — same access model as the /pay page
// and get_invoice_for_payment RPC: the invoice UUID itself is the access
// token, and only non-draft invoices are ever served.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = createServiceClient();

  const { data: invoice } = await supabase
    .from("invoices")
    .select("invoice_number, grand_total, amount_paid, status, business_id")
    .eq("id", id)
    .maybeSingle();

  if (!invoice || invoice.status === "draft") {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  const { data: business } = await supabase
    .from("businesses")
    .select("name, upi_id")
    .eq("id", invoice.business_id)
    .single();

  if (!business?.upi_id) {
    return NextResponse.json({ error: "No UPI ID configured for this business" }, { status: 404 });
  }

  const balanceDue = Number(invoice.grand_total) - Number(invoice.amount_paid);
  const uri = buildUpiUri({
    vpa: business.upi_id,
    payeeName: business.name,
    amount: Math.max(balanceDue, 0),
    note: `Invoice ${invoice.invoice_number ?? ""}`.trim(),
  });

  const dataUrl = await generateUpiQrDataUrl(uri);
  const pngBuffer = Buffer.from(dataUrl.split(",")[1], "base64");

  return new NextResponse(new Uint8Array(pngBuffer), {
    headers: { "Content-Type": "image/png", "Cache-Control": "no-store" },
  });
}
