import Link from "next/link";
import { Plus, Pencil } from "lucide-react";
import { requireBusiness } from "@/lib/current-business";
import { createClient } from "@/lib/supabase/server";
import { deleteCustomer } from "@/lib/actions/customers";
import { stateNameFromCode } from "@/lib/gst/states";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { DeleteButton } from "@/components/delete-button";

export default async function CustomersPage() {
  const business = await requireBusiness();
  const supabase = await createClient();
  const { data: customers } = await supabase
    .from("customers")
    .select("*")
    .eq("business_id", business.id)
    .order("name");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Customers</h1>
          <p className="text-sm text-slate-500">Manage the people and companies you invoice.</p>
        </div>
        <Link href="/customers/new" className={buttonVariants({})}>
          <Plus className="h-4 w-4" /> Add customer
        </Link>
      </div>

      <Card>
        <CardContent className="p-0">
          {!customers || customers.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">No customers yet. Add your first one to get started.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>GSTIN</TableHead>
                  <TableHead className="w-24">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customers.map((customer) => (
                  <TableRow key={customer.id}>
                    <TableCell className="font-medium text-slate-900">{customer.name}</TableCell>
                    <TableCell className="text-slate-500">{customer.email || customer.phone || "-"}</TableCell>
                    <TableCell className="text-slate-500">{stateNameFromCode(customer.state_code) ?? customer.state_code}</TableCell>
                    <TableCell className="text-slate-500">{customer.gstin || "B2C"}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Link
                          href={`/customers/${customer.id}/edit`}
                          aria-label="Edit"
                          className={buttonVariants({ variant: "ghost", size: "icon" })}
                        >
                          <Pencil className="h-4 w-4 text-slate-500" />
                        </Link>
                        <DeleteButton action={deleteCustomer.bind(null, customer.id)} confirmMessage="Delete this customer?" />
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
