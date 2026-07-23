import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getInvoiceDocumentData } from "@/lib/invoice-data";
import { renderInvoicePdf } from "@/lib/pdf/render";
import { sendInvoiceEmail } from "@/lib/email/send-invoice";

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
    return NextResponse.json({ error: "Finalize the invoice before sending." }, { status: 400 });
  }

  try {
    const pdfBuffer = await renderInvoicePdf(data);
    await sendInvoiceEmail(data, pdfBuffer);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed to send email" }, { status: 500 });
  }

  await supabase.from("invoices").update({ sent_at: new Date().toISOString() }).eq("id", id);

  return NextResponse.json({ ok: true });
}
