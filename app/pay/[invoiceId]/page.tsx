import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { stateNameFromCode } from "@/lib/gst/states";
import { formatCurrency } from "@/lib/utils";
import { buildUpiUri } from "@/lib/upi";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { buttonVariants } from "@/components/ui/button";
import type { PublicInvoicePayload } from "@/types/database";

export default async function PublicInvoicePage({ params }: { params: Promise<{ invoiceId: string }> }) {
  const { invoiceId } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("get_invoice_for_payment", { p_invoice_id: invoiceId });
  if (error || !data) notFound();

  const payload = data as unknown as PublicInvoicePayload;
  const { invoice, business, customer, line_items } = payload;
  const balanceDue = Number(invoice.grand_total) - Number(invoice.amount_paid);
  const upiUri = business.upi_id && balanceDue > 0
    ? buildUpiUri({
        vpa: business.upi_id,
        payeeName: business.name,
        amount: balanceDue,
        note: `Invoice ${invoice.invoice_number ?? ""}`.trim(),
      })
    : null;

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">{business.name}</h1>
            <p className="text-sm text-slate-500">Invoice {invoice.invoice_number}</p>
          </div>
          <StatusBadge status={invoice.status} />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Bill to {customer.name}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Description</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>Rate</TableHead>
                  <TableHead>Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {line_items.map((line, i) => (
                  <TableRow key={i}>
                    <TableCell>{line.description}</TableCell>
                    <TableCell>{line.quantity}</TableCell>
                    <TableCell>{line.unit}</TableCell>
                    <TableCell>{formatCurrency(line.rate)}</TableCell>
                    <TableCell>{formatCurrency(line.line_total)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1 pt-6 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Subtotal</span>
              <span>{formatCurrency(invoice.subtotal)}</span>
            </div>
            {invoice.is_interstate ? (
              <div className="flex justify-between">
                <span className="text-slate-500">IGST</span>
                <span>{formatCurrency(invoice.igst_total)}</span>
              </div>
            ) : (
              <>
                <div className="flex justify-between">
                  <span className="text-slate-500">CGST</span>
                  <span>{formatCurrency(invoice.cgst_total)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">SGST</span>
                  <span>{formatCurrency(invoice.sgst_total)}</span>
                </div>
              </>
            )}
            <div className="flex justify-between border-t border-slate-200 pt-1 font-semibold text-slate-900">
              <span>Total</span>
              <span>{formatCurrency(invoice.grand_total)}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Balance due</span>
              <span>{formatCurrency(balanceDue)}</span>
            </div>
          </CardContent>
        </Card>

        {upiUri && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Pay via UPI</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-3 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/invoices/${invoice.id}/upi-qr`} alt="UPI payment QR code" width={200} height={200} />
              <p className="text-sm text-slate-500">Scan with any UPI app (GPay/PhonePe/Paytm) to pay {formatCurrency(balanceDue)}.</p>
              <a href={upiUri} className={buttonVariants({ className: "w-full sm:hidden" })}>
                Pay {formatCurrency(balanceDue)} with UPI app
              </a>
            </CardContent>
          </Card>
        )}

        {business.bank_account_number && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Bank transfer details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm text-slate-600">
              <p>{business.bank_account_name}</p>
              <p>{business.bank_name}</p>
              <p>A/C: {business.bank_account_number}</p>
              <p>IFSC: {business.bank_ifsc}</p>
            </CardContent>
          </Card>
        )}

        <p className="text-center text-xs text-slate-400">
          {business.gstin && `GSTIN: ${business.gstin} · `}
          {stateNameFromCode(invoice.place_of_supply ?? "")}
        </p>
      </div>
    </div>
  );
}
