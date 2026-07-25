"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { isAdminEmail } from "@/lib/admin";
import { computeExtendedAccessUntil } from "@/lib/subscription";

export interface RecordPaymentState {
  error?: string;
  success?: string;
}

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!isAdminEmail(user.email)) redirect("/dashboard");
  return user;
}

export async function recordSubscriptionPayment(
  businessId: string,
  _prevState: RecordPaymentState,
  formData: FormData,
): Promise<RecordPaymentState> {
  await requireAdmin();

  const amount = Number(formData.get("amount") || 0);
  const extensionDays = Number(formData.get("extension_days") || 0);
  const plan = String(formData.get("plan") || "").trim();
  const notes = String(formData.get("notes") || "").trim();

  if (!Number.isFinite(amount) || amount < 0) return { error: "Amount must be zero or a positive number." };
  if (!Number.isFinite(extensionDays) || extensionDays <= 0) return { error: "Extension days must be a positive number." };

  const service = createServiceClient();

  const { data: business, error: fetchError } = await service
    .from("businesses")
    .select("access_until")
    .eq("id", businessId)
    .single();
  if (fetchError || !business) return { error: "Business not found." };

  const newAccessUntil = computeExtendedAccessUntil(business.access_until, extensionDays);

  const { error: paymentError } = await service.from("subscription_payments").insert({
    business_id: businessId,
    amount,
    plan: plan || null,
    extends_access_to: newAccessUntil.toISOString(),
    notes: notes || null,
  });
  if (paymentError) return { error: paymentError.message };

  const { error: updateError } = await service
    .from("businesses")
    .update({ access_until: newAccessUntil.toISOString(), plan: plan || undefined })
    .eq("id", businessId);
  if (updateError) return { error: updateError.message };

  revalidatePath("/admin");
  return { success: `Access extended to ${newAccessUntil.toLocaleDateString("en-IN")}.` };
}
