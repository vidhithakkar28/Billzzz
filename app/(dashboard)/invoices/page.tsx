import Link from "next/link";
import { Plus } from "lucide-react";
import { requireBusiness } from "@/lib/current-business";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency, formatDate, cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import type { InvoiceStatus } from "@/types/database";

const STATUS_FILTERS: { label: string; value: InvoiceStatus | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Draft", value: "draft" },
  { label: "Sent", value: "sent" },
  { label: "Partially Paid", value: "partially_paid" },
  { label: "Paid", value: "paid" },
  { label: "Overdue", value: "overdue" },
];

const VALID_STATUSES = new Set<string>(STATUS_FILTERS.map((f) => f.value).filter((v) => v !== "all"));

function isInvoiceStatus(value: string): value is InvoiceStatus {
  return VALID_STATUSES.has(value);
}

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const business = await requireBusiness();
  const supabase = await createClient();

  let query = supabase
    .from("invoices")
    .select("*, customer:customers(name)")
    .eq("business_id", business.id)
    .order("created_at", { ascending: false });

  if (status && isInvoiceStatus(status)) {
    query = query.eq("status", status);
  }

  const { data: invoices } = await query;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Invoices</h1>
          <p className="text-sm text-slate-500">All invoices for your business.</p>
        </div>
        <Link href="/invoices/new" className={buttonVariants({})}>
          <Plus className="h-4 w-4" /> New invoice
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((f) => (
          <Link
            key={f.value}
            href={f.value === "all" ? "/invoices" : `/invoices?status=${f.value}`}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium",
              (status ?? "all") === f.value
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
            )}
          >
            {f.label}
          </Link>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          {!invoices || invoices.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">No invoices found.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Due date</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((inv) => (
                  <TableRow key={inv.id} className="cursor-pointer">
                    <TableCell>
                      <Link href={`/invoices/${inv.id}`} className="font-medium text-slate-900 hover:underline">
                        {inv.invoice_number ?? "Draft"}
                      </Link>
                    </TableCell>
                    <TableCell className="text-slate-500">
                      {(inv as unknown as { customer: { name: string } | null }).customer?.name ?? "-"}
                    </TableCell>
                    <TableCell className="text-slate-500">{formatDate(inv.due_date)}</TableCell>
                    <TableCell className="text-slate-500">{formatCurrency(inv.grand_total)}</TableCell>
                    <TableCell>
                      <StatusBadge status={inv.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
