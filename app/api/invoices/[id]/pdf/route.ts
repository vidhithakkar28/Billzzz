import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getInvoiceDocumentData } from "@/lib/invoice-data";
import { renderInvoicePdf } from "@/lib/pdf/render";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const data = await getInvoiceDocumentData(supabase, id);
  if (!data) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });

  const pdfBuffer = await renderInvoicePdf(data);

  return new NextResponse(new Uint8Array(pdfBuffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${data.invoice.invoice_number ?? "invoice"}.pdf"`,
    },
  });
}
