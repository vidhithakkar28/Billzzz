"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isValidGstinFormat } from "@/lib/gst/validate-gstin";
import { isValidVpa } from "@/lib/upi";
import { isValidAccountHolderName, isValidBankName, isValidAccountNumber, isValidIfsc } from "@/lib/bank-details";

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
  const upiId = String(formData.get("upi_id") || "").trim();
  const bankAccountName = String(formData.get("bank_account_name") || "").trim();
  const bankAccountNumber = String(formData.get("bank_account_number") || "").trim();
  const bankIfsc = String(formData.get("bank_ifsc") || "").trim().toUpperCase();
  const bankName = String(formData.get("bank_name") || "").trim();

  if (!name) return { error: "Business name is required." };
  if (!stateCode) return { error: "State is required." };
  if (gstin && !isValidGstinFormat(gstin)) return { error: "GSTIN format is invalid." };
  if (!invoicePrefix) return { error: "Invoice prefix is required." };
  if (upiId && !isValidVpa(upiId)) return { error: "That doesn't look like a valid UPI ID (e.g. name@okhdfcbank)." };
  if (bankAccountName && !isValidAccountHolderName(bankAccountName))
    return { error: "Account holder name looks invalid — use letters only, full name (e.g. Ramesh Shantilal)." };
  if (bankName && !isValidBankName(bankName))
    return { error: "Bank name looks invalid — use the full bank name (e.g. HDFC Bank)." };
  if (bankAccountNumber && !isValidAccountNumber(bankAccountNumber))
    return { error: "Account number should be 9-18 digits, numbers only." };
  if (bankIfsc && !isValidIfsc(bankIfsc))
    return { error: "IFSC code format is invalid (e.g. HDFC0001234)." };

  const { error } = await supabase.from("businesses").upsert({
    id: user.id,
    name,
    state_code: stateCode,
    gstin: gstin || null,
    address: String(formData.get("address") || "") || null,
    contact_email: String(formData.get("contact_email") || "") || null,
    contact_phone: String(formData.get("contact_phone") || "") || null,
    bank_account_name: bankAccountName || null,
    bank_account_number: bankAccountNumber || null,
    bank_ifsc: bankIfsc || null,
    bank_name: bankName || null,
    invoice_prefix: invoicePrefix,
    upi_id: upiId || null,
  });

  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  redirect("/dashboard");
}
