"use client";

import { useActionState } from "react";
import { createItem, updateItem, type ItemActionState } from "@/lib/actions/items";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { GstRateSelect } from "@/components/gst-rate-select";
import type { Item } from "@/types/database";

const initialState: ItemActionState = {};

export function ItemForm({ item }: { item?: Item }) {
  const action = item ? updateItem.bind(null, item.id) : createItem;
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="name">Item / service name *</Label>
          <Input id="name" name="name" required defaultValue={item?.name} />
        </div>
        <div>
          <Label htmlFor="hsn_sac_code">HSN / SAC code *</Label>
          <Input id="hsn_sac_code" name="hsn_sac_code" required defaultValue={item?.hsn_sac_code} />
        </div>
        <div>
          <Label htmlFor="price">Unit price (INR) *</Label>
          <Input id="price" name="price" type="number" step="0.01" min="0" required defaultValue={item?.price} />
        </div>
        <div>
          <Label htmlFor="unit">Unit of measurement</Label>
          <Input id="unit" name="unit" placeholder="e.g. hr, pcs, kg" defaultValue={item?.unit ?? "unit"} />
        </div>
        <div>
          <Label htmlFor="gst_rate">GST rate *</Label>
          <GstRateSelect id="gst_rate" name="gst_rate" required defaultValue={item?.gst_rate ?? 18} />
        </div>
      </div>
      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" name="description" defaultValue={item?.description ?? ""} />
      </div>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : item ? "Save changes" : "Add item"}
      </Button>
    </form>
  );
}
