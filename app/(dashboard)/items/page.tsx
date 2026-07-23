import Link from "next/link";
import { Plus, Pencil } from "lucide-react";
import { requireBusiness } from "@/lib/current-business";
import { createClient } from "@/lib/supabase/server";
import { deleteItem } from "@/lib/actions/items";
import { formatCurrency } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { DeleteButton } from "@/components/delete-button";

export default async function ItemsPage() {
  const business = await requireBusiness();
  const supabase = await createClient();
  const { data: items } = await supabase
    .from("items")
    .select("*")
    .eq("business_id", business.id)
    .order("name");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Items &amp; services</h1>
          <p className="text-sm text-slate-500">Your catalog of billable items, with HSN/SAC codes and GST rates.</p>
        </div>
        <Link href="/items/new" className={buttonVariants({})}>
          <Plus className="h-4 w-4" /> Add item
        </Link>
      </div>

      <Card>
        <CardContent className="p-0">
          {!items || items.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">No items yet. Add your first one to get started.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>HSN/SAC</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>GST</TableHead>
                  <TableHead className="w-24">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium text-slate-900">{item.name}</TableCell>
                    <TableCell className="text-slate-500">{item.hsn_sac_code}</TableCell>
                    <TableCell className="text-slate-500">{formatCurrency(item.price)}</TableCell>
                    <TableCell className="text-slate-500">{item.unit}</TableCell>
                    <TableCell className="text-slate-500">{item.gst_rate}%</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Link
                          href={`/items/${item.id}/edit`}
                          aria-label="Edit"
                          className={buttonVariants({ variant: "ghost", size: "icon" })}
                        >
                          <Pencil className="h-4 w-4 text-slate-500" />
                        </Link>
                        <DeleteButton action={deleteItem.bind(null, item.id)} confirmMessage="Delete this item?" />
                      </div>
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
