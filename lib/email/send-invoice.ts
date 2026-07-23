import { Resend } from "resend";
import { formatCurrency } from "@/lib/utils";
import type { InvoiceDocumentData } from "@/lib/invoice-data";

export async function sendInvoiceEmail(data: InvoiceDocumentData, pdfBuffer: Buffer) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY is not configured.");
  if (!data.customer.email) throw new Error("Customer has no email address on file.");

  const resend = new Resend(apiKey);
  const fromAddress = process.env.RESEND_FROM_EMAIL || "invoices@resend.dev";

  const { error } = await resend.emails.send({
    from: `${data.business.name} <${fromAddress}>`,
    to: data.customer.email,
    subject: `Invoice ${data.invoice.invoice_number ?? ""} from ${data.business.name}`,
    html: `
      <p>Dear ${data.customer.name},</p>
      <p>Please find attached invoice <strong>${data.invoice.invoice_number}</strong> for <strong>${formatCurrency(data.invoice.grand_total)}</strong>${
        data.invoice.due_date ? `, due on ${data.invoice.due_date}` : ""
      }.</p>
      <p>Thank you for your business.</p>
      <p>${data.business.name}</p>
    `,
    attachments: [
      {
        filename: `${data.invoice.invoice_number ?? "invoice"}.pdf`,
        content: pdfBuffer.toString("base64"),
      },
    ],
  });

  if (error) throw new Error(error.message);
}
