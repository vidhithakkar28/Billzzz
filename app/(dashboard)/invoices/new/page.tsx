import { requireBusiness } from "@/lib/current-business";
import { createClient } from "@/lib/supabase/server";
import { InvoiceForm } from "@/components/invoice-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function NewInvoicePage() {
  const business = await requireBusiness();
  const supabase = await createClient();
  const [{ data: customers }, { data: items }] = await Promise.all([
    supabase.from("customers").select("*").eq("business_id", business.id).order("name"),
    supabase.from("items").select("*").eq("business_id", business.id).order("name"),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-slate-900">New invoice</h1>
      <Card>
        <CardHeader>
          <CardTitle>Invoice details</CardTitle>
        </CardHeader>
        <CardContent>
          <InvoiceForm businessStateCode={business.state_code} customers={customers ?? []} items={items ?? []} />
        </CardContent>
      </Card>
    </div>
  );
}
