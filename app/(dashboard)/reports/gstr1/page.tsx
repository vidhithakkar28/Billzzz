import { Download } from "lucide-react";
import { requireBusiness } from "@/lib/current-business";
import { createClient } from "@/lib/supabase/server";
import { getGstr1Report } from "@/lib/export/gstr1";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button, buttonVariants } from "@/components/ui/button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";

function firstDayOfMonth(): string {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export default async function Gstr1ReportPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const { from, to } = await searchParams;
  const business = await requireBusiness();
  const supabase = await createClient();

  const fromDate = from || firstDayOfMonth();
  const toDate = to || today();

  const report = await getGstr1Report(supabase, business.id, fromDate, toDate);
  const excelHref = `/api/reports/gstr1?from=${fromDate}&to=${toDate}&format=excel`;
  const jsonHref = `/api/reports/gstr1?from=${fromDate}&to=${toDate}&format=json`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">GSTR-1 export</h1>
        <p className="text-sm text-slate-500">Sales summary grouped by tax rate and customer, ready for your CA.</p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form className="flex flex-wrap items-end gap-3" method="get">
            <div>
              <Label htmlFor="from">From</Label>
              <Input id="from" name="from" type="date" defaultValue={fromDate} />
            </div>
            <div>
              <Label htmlFor="to">To</Label>
              <Input id="to" name="to" type="date" defaultValue={toDate} />
            </div>
            <Button type="submit" variant="outline">
              Apply
            </Button>
            <a href={excelHref} className={buttonVariants({})}>
              <Download className="h-4 w-4" /> Download Excel
            </a>
            <a href={jsonHref} className={buttonVariants({ variant: "outline" })} target="_blank" rel="noreferrer">
              View JSON
            </a>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Summary by tax rate</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Rate</TableHead>
                <TableHead>Taxable value</TableHead>
                <TableHead>CGST</TableHead>
                <TableHead>SGST</TableHead>
                <TableHead>IGST</TableHead>
                <TableHead>Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {report.rateSummary.map((row) => (
                <TableRow key={row.gstRate}>
                  <TableCell>{row.gstRate}%</TableCell>
                  <TableCell>{formatCurrency(row.taxableValue)}</TableCell>
                  <TableCell>{formatCurrency(row.cgst)}</TableCell>
                  <TableCell>{formatCurrency(row.sgst)}</TableCell>
                  <TableCell>{formatCurrency(row.igst)}</TableCell>
                  <TableCell>{formatCurrency(row.total)}</TableCell>
                </TableRow>
              ))}
              {report.rateSummary.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-slate-500">
                    No finalized invoices in this period.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>By customer / invoice</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice #</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>GSTIN</TableHead>
                <TableHead>Taxable value</TableHead>
                <TableHead>Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {report.invoices.map((row) => (
                <TableRow key={row.invoiceNumber}>
                  <TableCell>{row.invoiceNumber}</TableCell>
                  <TableCell>{formatDate(row.issueDate)}</TableCell>
                  <TableCell>{row.customerName}</TableCell>
                  <TableCell>{row.customerGstin || "B2C"}</TableCell>
                  <TableCell>{formatCurrency(row.taxableValue)}</TableCell>
                  <TableCell>{formatCurrency(row.total)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
