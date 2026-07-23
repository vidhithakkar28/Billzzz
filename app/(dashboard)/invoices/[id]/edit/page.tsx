import { notFound, redirect } from "next/navigation";
import { requireBusiness } from "@/lib/current-business";
import { createClient } from "@/lib/supabase/server";
import { InvoiceForm } from "@/components/invoice-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function EditInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const business = await requireBusiness();
  const supabase = await createClient();

  const [{ data: invoice }, { data: lines }, { data: customers }, { data: items }] = await Promise.all([
    supabase.from("invoices").select("*").eq("id", id).maybeSingle(),
    supabase.from("invoice_line_items").select("*").eq("invoice_id", id).order("sort_order"),
    supabase.from("customers").select("*").eq("business_id", business.id).order("name"),
    supabase.from("items").select("*").eq("business_id", business.id).order("name"),
  ]);

  if (!invoice) notFound();
  if (invoice.status !== "draft") redirect(`/invoices/${id}`);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-slate-900">Edit invoice</h1>
      <Card>
        <CardHeader>
          <CardTitle>Invoice details</CardTitle>
        </CardHeader>
        <CardContent>
          <InvoiceForm
            businessStateCode={business.state_code}
            customers={customers ?? []}
            items={items ?? []}
            invoice={invoice}
            existingLines={lines ?? []}
          />
        </CardContent>
      </Card>
    </div>
  );
}
