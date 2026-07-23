"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isValidGstRate } from "@/lib/gst/rates";

export interface ItemActionState {
  error?: string;
}

function itemFromForm(formData: FormData) {
  const name = String(formData.get("name") || "").trim();
  const hsnSacCode = String(formData.get("hsn_sac_code") || "").trim();
  const price = Number(formData.get("price"));
  const gstRate = Number(formData.get("gst_rate"));
  const unit = String(formData.get("unit") || "unit").trim() || "unit";
  const description = String(formData.get("description") || "").trim() || null;

  return { name, hsnSacCode, price, gstRate, unit, description };
}

export async function createItem(_prevState: ItemActionState, formData: FormData): Promise<ItemActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { name, hsnSacCode, price, gstRate, unit, description } = itemFromForm(formData);
  if (!name) return { error: "Item name is required." };
  if (!hsnSacCode) return { error: "HSN/SAC code is required." };
  if (!Number.isFinite(price) || price < 0) return { error: "Price must be a non-negative number." };
  if (!isValidGstRate(gstRate)) return { error: "GST rate must be 0, 5, 12, 18 or 28." };

  const { error } = await supabase.from("items").insert({
    business_id: user.id,
    name,
    hsn_sac_code: hsnSacCode,
    price,
    gst_rate: gstRate,
    unit,
    description,
  });

  if (error) return { error: error.message };

  revalidatePath("/items");
  redirect("/items");
}

export async function updateItem(
  itemId: string,
  _prevState: ItemActionState,
  formData: FormData,
): Promise<ItemActionState> {
  const supabase = await createClient();
  const { name, hsnSacCode, price, gstRate, unit, description } = itemFromForm(formData);
  if (!name) return { error: "Item name is required." };
  if (!hsnSacCode) return { error: "HSN/SAC code is required." };
  if (!Number.isFinite(price) || price < 0) return { error: "Price must be a non-negative number." };
  if (!isValidGstRate(gstRate)) return { error: "GST rate must be 0, 5, 12, 18 or 28." };

  const { error } = await supabase
    .from("items")
    .update({ name, hsn_sac_code: hsnSacCode, price, gst_rate: gstRate, unit, description })
    .eq("id", itemId);

  if (error) return { error: error.message };

  revalidatePath("/items");
  redirect("/items");
}

export async function deleteItem(itemId: string) {
  "use server";
  const supabase = await createClient();
  await supabase.from("items").delete().eq("id", itemId);
  revalidatePath("/items");
}
