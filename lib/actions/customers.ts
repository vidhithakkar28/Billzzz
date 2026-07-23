"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isValidGstinFormat } from "@/lib/gst/validate-gstin";

export interface CustomerActionState {
  error?: string;
}

function customerFromForm(formData: FormData) {
  const name = String(formData.get("name") || "").trim();
  const stateCode = String(formData.get("state_code") || "");
  const gstin = String(formData.get("gstin") || "").trim().toUpperCase();

  return {
    name,
    stateCode,
    gstin,
    email: String(formData.get("email") || "").trim() || null,
    phone: String(formData.get("phone") || "").trim() || null,
    address: String(formData.get("address") || "").trim() || null,
  };
}

export async function createCustomer(
  _prevState: CustomerActionState,
  formData: FormData,
): Promise<CustomerActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { name, stateCode, gstin, email, phone, address } = customerFromForm(formData);
  if (!name) return { error: "Customer name is required." };
  if (!stateCode) return { error: "State is required." };
  if (gstin && !isValidGstinFormat(gstin)) return { error: "GSTIN format is invalid." };

  const { error } = await supabase.from("customers").insert({
    business_id: user.id,
    name,
    state_code: stateCode,
    gstin: gstin || null,
    email,
    phone,
    address,
  });

  if (error) return { error: error.message };

  revalidatePath("/customers");
  redirect("/customers");
}

export async function updateCustomer(
  customerId: string,
  _prevState: CustomerActionState,
  formData: FormData,
): Promise<CustomerActionState> {
  const supabase = await createClient();
  const { name, stateCode, gstin, email, phone, address } = customerFromForm(formData);
  if (!name) return { error: "Customer name is required." };
  if (!stateCode) return { error: "State is required." };
  if (gstin && !isValidGstinFormat(gstin)) return { error: "GSTIN format is invalid." };

  const { error } = await supabase
    .from("customers")
    .update({ name, state_code: stateCode, gstin: gstin || null, email, phone, address })
    .eq("id", customerId);

  if (error) return { error: error.message };

  revalidatePath("/customers");
  redirect("/customers");
}

export async function deleteCustomer(customerId: string) {
  "use server";
  const supabase = await createClient();
  await supabase.from("customers").delete().eq("id", customerId);
  revalidatePath("/customers");
}
