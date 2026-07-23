import { getCurrentBusiness } from "@/lib/current-business";
import { BusinessProfileForm } from "@/components/business-profile-form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default async function BusinessProfilePage() {
  const business = await getCurrentBusiness();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Business profile</h1>
        <p className="text-sm text-slate-500">
          {business ? "Update your business details." : "Complete your business profile to start creating invoices."}
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Used on every invoice you send and for GST tax-split calculations.</CardDescription>
        </CardHeader>
        <CardContent>
          <BusinessProfileForm business={business} />
        </CardContent>
      </Card>
    </div>
  );
}
