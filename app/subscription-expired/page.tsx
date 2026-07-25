import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentBusiness } from "@/lib/current-business";
import { isAdminEmail } from "@/lib/admin";
import { hasActiveAccess } from "@/lib/subscription";
import { formatDate } from "@/lib/utils";
import { signOut } from "@/lib/actions/auth";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default async function SubscriptionExpiredPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const business = await getCurrentBusiness();
  // If access is actually still fine (e.g. admin just recorded a payment),
  // don't strand the user here — send them back in.
  if (!business || isAdminEmail(user.email) || hasActiveAccess(business.access_until)) {
    redirect("/dashboard");
  }

  const upiId = process.env.ADMIN_UPI_ID;
  const contactEmail = process.env.ADMIN_CONTACT_EMAIL;
  const contactWhatsapp = process.env.ADMIN_CONTACT_WHATSAPP;

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <Logo />
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Your free trial has ended</CardTitle>
            <CardDescription>
              Access for {business.name} expired on {formatDate(business.access_until)}. Your data is safe — pay to
              pick up right where you left off.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {upiId && (
              <div className="rounded-md border border-slate-200 p-3">
                <p className="font-medium text-slate-900">Pay via UPI</p>
                <p className="text-slate-500">
                  Send your subscription payment to <span className="font-mono text-slate-900">{upiId}</span>, then
                  let us know so we can reactivate your account.
                </p>
              </div>
            )}
            {(contactEmail || contactWhatsapp) && (
              <div className="rounded-md border border-slate-200 p-3">
                <p className="font-medium text-slate-900">Let us know you&apos;ve paid</p>
                {contactEmail && (
                  <p className="text-slate-500">
                    Email: <a href={`mailto:${contactEmail}`} className="underline">{contactEmail}</a>
                  </p>
                )}
                {contactWhatsapp && (
                  <p className="text-slate-500">
                    WhatsApp:{" "}
                    <a href={`https://wa.me/${contactWhatsapp}`} target="_blank" rel="noreferrer" className="underline">
                      {contactWhatsapp}
                    </a>
                  </p>
                )}
              </div>
            )}
            {!upiId && !contactEmail && !contactWhatsapp && (
              <p className="text-slate-500">Contact the Billzzz team to reactivate your account.</p>
            )}
            <form action={signOut}>
              <Button type="submit" variant="outline" className="w-full">
                Sign out
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
