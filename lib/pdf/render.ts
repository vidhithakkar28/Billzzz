import { createElement } from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import { InvoiceDocument } from "./InvoiceDocument";
import type { InvoiceDocumentData } from "@/lib/invoice-data";

export async function renderInvoicePdf(data: InvoiceDocumentData): Promise<Buffer> {
  // InvoiceDocument's root render output is a <Document>, but its own props
  // (InvoiceDocumentData) aren't DocumentProps, so react-pdf's element type
  // constraint needs an explicit cast here.
  const element = createElement(InvoiceDocument, data) as Parameters<typeof renderToBuffer>[0];
  return renderToBuffer(element);
}
