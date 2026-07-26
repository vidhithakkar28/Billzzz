import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { requireBusiness } from "@/lib/current-business";
import { createClient } from "@/lib/supabase/server";
import { finalizeInvoice, deleteInvoice } from "@/lib/actions/invoices";
import { stateNameFromCode } from "@/lib/gst/states";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import { DeleteButton } from "@/components/delete-button";
import { InvoiceActions } from "@/components/invoice-actions";
import { RecordPaymentForm } from "@/components/record-payment-form";

export default async function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const business = await requireBusiness();
  const supabase = await createClient();

  const [{ data: invoice }, { data: lines }, { data: payments }] = await Promise.all([
    supabase.from("invoices").select("*, customer:customers(*)").eq("id", id).maybeSingle(),
    supabase.from("invoice_line_items").select("*").eq("invoice_id", id).order("sort_order"),
    supabase.from("payments").select("*").eq("invoice_id", id).order("paid_on", { ascending: false }),
  ]);

  if (!invoice) notFound();

  const customer = (invoice as unknown as { customer: { name: string; email: string | null; phone: string | null; gstin: string | null; address: string | null; state_code: string } }).customer;
  const balanceDue = Number(invoice.grand_total) - Number(invoice.amount_paid);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const shareUrl = `${appUrl}/pay/${invoice.id}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold text-slate-900">{invoice.invoice_number ?? "Draft invoice"}</h1>
            <StatusBadge status={invoice.status} />
          </div>
          <p className="text-sm text-slate-500">
            Issued {formatDate(invoice.issue_date)} · Due {formatDate(invoice.due_date)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {invoice.status === "draft" && (
            <>
              <Link href={`/invoices/${invoice.id}/edit`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                <Pencil className="h-4 w-4" /> Edit
              </Link>
              <form action={finalizeInvoice.bind(null, invoice.id)}>
                <Button type="submit" size="sm">
                  Finalize &amp; assign number
                </Button>
              </form>
              <DeleteButton action={deleteInvoice.bind(null, invoice.id)} confirmMessage="Delete this draft invoice?" />
            </>
          )}
        </div>
      </div>

      {invoice.status !== "draft" && (
        <Card>
          <CardContent className="p-4">
            <InvoiceActions
              invoiceId={invoice.id}
              customerEmail={customer?.email ?? null}
              customerPhone={customer?.phone ?? null}
              invoiceNumber={invoice.invoice_number}
              grandTotal={invoice.grand_total}
              balanceDue={balanceDue}
              shareUrl={shareUrl}
              businessName={business.name}
              upiId={business.upi_id}
            />
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Line items</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Description</TableHead>
                  <TableHead>HSN/SAC</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>Rate</TableHead>
                  <TableHead>GST</TableHead>
                  <TableHead>Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(lines ?? []).map((line) => (
                  <TableRow key={line.id}>
                    <TableCell className="font-medium text-slate-900">{line.description}</TableCell>
                    <TableCell className="text-slate-500">{line.hsn_sac_code}</TableCell>
                    <TableCell className="text-slate-500">{line.quantity}</TableCell>
                    <TableCell className="text-slate-500">{line.unit}</TableCell>
                    <TableCell className="text-slate-500">{formatCurrency(line.rate)}</TableCell>
                    <TableCell className="text-slate-500">{line.gst_rate}%</TableCell>
                    <TableCell className="text-slate-900">{formatCurrency(line.line_total)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal</span>
                <span className="text-slate-900">{formatCurrency(invoice.subtotal)}</span>
              </div>
              {invoice.is_interstate ? (
                <div className="flex justify-between">
                  <span className="text-slate-500">IGST</span>
                  <span className="text-slate-900">{formatCurrency(invoice.igst_total)}</span>
                </div>
              ) : (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-500">CGST</span>
                    <span className="text-slate-900">{formatCurrency(invoice.cgst_total)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">SGST</span>
                    <span className="text-slate-900">{formatCurrency(invoice.sgst_total)}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-1 font-semibold text-slate-900">
                <span>Total</span>
                <span>{formatCurrency(invoice.grand_total)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Paid</span>
                <span>{formatCurrency(invoice.amount_paid)}</span>
              </div>
              <div className="flex justify-between font-medium text-slate-900">
                <span>Balance due</span>
                <span>{formatCurrency(balanceDue)}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Customer</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm text-slate-600">
              <p className="font-medium text-slate-900">{customer?.name}</p>
              {customer?.gstin && <p>GSTIN: {customer.gstin}</p>}
              <p>{customer?.address}</p>
              <p>{stateNameFromCode(customer?.state_code ?? "")}</p>
              {customer?.email && <p>{customer.email}</p>}
            </CardContent>
          </Card>
        </div>
      </div>

      {invoice.status !== "draft" && (
        <Card>
          <CardHeader>
            <CardTitle>Payments</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {balanceDue > 0 && <RecordPaymentForm invoiceId={invoice.id} balanceDue={balanceDue} />}
            {payments && payments.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>{formatDate(p.paid_on)}</TableCell>
                      <TableCell>{formatCurrency(p.amount)}</TableCell>
                      <TableCell className="capitalize">{p.method.replace("_", " ")}</TableCell>
                      <TableCell className="text-slate-500">{p.notes || "-"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-sm text-slate-500">No payments recorded yet.</p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
