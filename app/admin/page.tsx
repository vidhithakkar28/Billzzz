import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { isAdminEmail } from "@/lib/admin";
import { hasActiveAccess } from "@/lib/subscription";
import { formatDate } from "@/lib/utils";
import { Logo } from "@/components/logo";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { RecordPaymentForm } from "@/components/admin/record-payment-form";
import { signOut } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!isAdminEmail(user.email)) redirect("/dashboard");

  const service = createServiceClient();
  const { data: businesses } = await service
    .from("businesses")
    .select("*")
    .order("created_at", { ascending: false });

  const rows = await Promise.all(
    (businesses ?? []).map(async (business) => {
      const { data: authUser } = await service.auth.admin.getUserById(business.id);
      return { business, ownerEmail: authUser?.user?.email ?? "—" };
    }),
  );

  const activeCount = rows.filter((r) => hasActiveAccess(r.business.access_until)).length;
  const expiredCount = rows.length - activeCount;

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Logo />
            <p className="mt-1 text-sm text-slate-500">Admin — businesses using Billzzz</p>
          </div>
          <form action={signOut}>
            <Button type="submit" variant="outline" size="sm">
              Sign out
            </Button>
          </form>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">Total businesses</p>
              <p className="text-2xl font-semibold text-slate-900">{rows.length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">Active access</p>
              <p className="text-2xl font-semibold text-emerald-700">{activeCount}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">Expired / pending payment</p>
              <p className="text-2xl font-semibold text-red-600">{expiredCount}</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardContent className="p-0">
            {rows.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No businesses have signed up yet.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Business</TableHead>
                    <TableHead>Owner email</TableHead>
                    <TableHead>Signed up</TableHead>
                    <TableHead>Access until</TableHead>
                    <TableHead>Plan</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="min-w-[420px]">Record a payment</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map(({ business, ownerEmail }) => {
                    const active = hasActiveAccess(business.access_until);
                    return (
                      <TableRow key={business.id}>
                        <TableCell className="font-medium text-slate-900">{business.name}</TableCell>
                        <TableCell className="text-slate-500">{ownerEmail}</TableCell>
                        <TableCell className="text-slate-500">{formatDate(business.created_at)}</TableCell>
                        <TableCell className="text-slate-500">{formatDate(business.access_until)}</TableCell>
                        <TableCell className="text-slate-500">{business.plan ?? "Trial"}</TableCell>
                        <TableCell>
                          <Badge variant={active ? "green" : "red"}>{active ? "Active" : "Expired"}</Badge>
                        </TableCell>
                        <TableCell>
                          <RecordPaymentForm businessId={business.id} />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
