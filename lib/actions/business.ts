"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isValidGstinFormat } from "@/lib/gst/validate-gstin";

export interface BusinessActionState {
  error?: string;
}

export async function upsertBusinessProfile(
  _prevState: BusinessActionState,
  formData: FormData,
): Promise<BusinessActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const name = String(formData.get("name") || "").trim();
  const stateCode = String(formData.get("state_code") || "");
  const gstin = String(formData.get("gstin") || "").trim().toUpperCase();
  const invoicePrefix = String(formData.get("invoice_prefix") || "INV-").trim();

  if (!name) return { error: "Business name is required." };
  if (!stateCode) return { error: "State is required." };
  if (gstin && !isValidGstinFormat(gstin)) return { error: "GSTIN format is invalid." };
  if (!invoicePrefix) return { error: "Invoice prefix is required." };

  const { error } = await supabase.from("businesses").upsert({
    id: user.id,
    name,
    state_code: stateCode,
    gstin: gstin || null,
    address: String(formData.get("address") || "") || null,
    contact_email: String(formData.get("contact_email") || "") || null,
    contact_phone: String(formData.get("contact_phone") || "") || null,
    bank_account_name: String(formData.get("bank_account_name") || "") || null,
    bank_account_number: String(formData.get("bank_account_number") || "") || null,
    bank_ifsc: String(formData.get("bank_ifsc") || "") || null,
    bank_name: String(formData.get("bank_name") || "") || null,
    invoice_prefix: invoicePrefix,
  });

  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  redirect("/dashboard");
}
