import Link from "next/link";
import { requireBusiness } from "@/lib/current-business";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";

export default async function DashboardPage() {
  const business = await requireBusiness();
  const supabase = await createClient();

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const [{ data: openInvoices }, { data: overdueInvoices }, { data: recentInvoices }, { data: monthPayments }] =
    await Promise.all([
      supabase
        .from("invoices")
        .select("grand_total, amount_paid")
        .eq("business_id", business.id)
        .in("status", ["sent", "partially_paid", "overdue"]),
      supabase.from("invoices").select("id", { count: "exact", head: true }).eq("business_id", business.id).eq("status", "overdue"),
      supabase
        .from("invoices")
        .select("*, customer:customers(name)")
        .eq("business_id", business.id)
        .order("created_at", { ascending: false })
        .limit(8),
      supabase
        .from("payments")
        .select("amount, invoices!inner(business_id)")
        .eq("invoices.business_id", business.id)
        .gte("paid_on", startOfMonth.toISOString().slice(0, 10)),
    ]);

  const outstanding = (openInvoices ?? []).reduce(
    (sum, inv) => sum + (Number(inv.grand_total) - Number(inv.amount_paid)),
    0,
  );
  const paidThisMonth = (monthPayments ?? []).reduce((sum, p) => sum + Number(p.amount), 0);
  const overdueCount = overdueInvoices?.length ?? 0;

  const stats = [
    { label: "Outstanding", value: formatCurrency(outstanding) },
    { label: "Paid this month", value: formatCurrency(paidThisMonth) },
    { label: "Overdue invoices", value: String(overdueCount) },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
        <p className="text-sm text-slate-500">Overview of {business.name}&apos;s invoicing activity.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="pt-6">
              <p className="text-sm text-slate-500">{s.label}</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent invoices</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {!recentInvoices || recentInvoices.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">
              No invoices yet.{" "}
              <Link href="/invoices/new" className="underline">
                Create your first invoice
              </Link>
              .
            </p>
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
                {recentInvoices.map((inv) => (
                  <TableRow key={inv.id}>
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
