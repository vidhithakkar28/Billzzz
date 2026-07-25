import { createElement } from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import { InvoiceDocument } from "./InvoiceDocument";
import { buildUpiUri } from "@/lib/upi";
import { generateUpiQrDataUrl } from "@/lib/upi-qr";
import type { InvoiceDocumentData } from "@/lib/invoice-data";

export async function renderInvoicePdf(data: InvoiceDocumentData): Promise<Buffer> {
  const balanceDue = Number(data.invoice.grand_total) - Number(data.invoice.amount_paid);
  const upiQrDataUrl =
    data.business.upi_id && balanceDue > 0
      ? await generateUpiQrDataUrl(
          buildUpiUri({
            vpa: data.business.upi_id,
            payeeName: data.business.name,
            amount: balanceDue,
            note: `Invoice ${data.invoice.invoice_number ?? ""}`.trim(),
          }),
        )
      : null;

  // InvoiceDocument's root render output is a <Document>, but its own props
  // (InvoiceDocumentData) aren't DocumentProps, so react-pdf's element type
  // constraint needs an explicit cast here.
  const element = createElement(InvoiceDocument, { ...data, upiQrDataUrl }) as Parameters<typeof renderToBuffer>[0];
  return renderToBuffer(element);
}
