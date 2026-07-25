"use client";

import { useActionState } from "react";
import { upsertBusinessProfile, type BusinessActionState } from "@/lib/actions/business";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { StateSelect } from "@/components/state-select";
import type { Business } from "@/types/database";

const initialState: BusinessActionState = {};

export function BusinessProfileForm({ business }: { business: Business | null }) {
  const [state, formAction, pending] = useActionState(upsertBusinessProfile, initialState);

  return (
    <form action={formAction} className="space-y-8">
      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">Business details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="name">Business name *</Label>
            <Input id="name" name="name" required defaultValue={business?.name} />
          </div>
          <div>
            <Label htmlFor="gstin">GSTIN</Label>
            <Input id="gstin" name="gstin" placeholder="15-character GSTIN" defaultValue={business?.gstin ?? ""} />
          </div>
          <div>
            <Label htmlFor="state_code">State *</Label>
            <StateSelect id="state_code" name="state_code" required defaultValue={business?.state_code ?? ""} />
          </div>
          <div>
            <Label htmlFor="invoice_prefix">Invoice number prefix *</Label>
            <Input id="invoice_prefix" name="invoice_prefix" required defaultValue={business?.invoice_prefix ?? "INV-"} />
          </div>
        </div>
        <div>
          <Label htmlFor="address">Address</Label>
          <Textarea id="address" name="address" defaultValue={business?.address ?? ""} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="contact_email">Contact email</Label>
            <Input id="contact_email" name="contact_email" type="email" defaultValue={business?.contact_email ?? ""} />
          </div>
          <div>
            <Label htmlFor="contact_phone">Contact phone</Label>
            <Input id="contact_phone" name="contact_phone" defaultValue={business?.contact_phone ?? ""} />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">UPI payments</h2>
        <div>
          <Label htmlFor="upi_id">UPI ID</Label>
          <Input id="upi_id" name="upi_id" placeholder="yourname@okhdfcbank" defaultValue={business?.upi_id ?? ""} />
          <p className="mt-1 text-xs text-slate-400">
            Shown as a scannable QR code (and a tap-to-pay link) on invoice emails, WhatsApp messages, PDFs, and the
            payment page — customers pay directly to this UPI ID from their own bank app.
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">Bank details (shown on invoice footer)</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="bank_account_name">Account holder name</Label>
            <Input
              id="bank_account_name"
              name="bank_account_name"
              placeholder="Full name, e.g. Ramesh Shantilal"
              defaultValue={business?.bank_account_name ?? ""}
            />
          </div>
          <div>
            <Label htmlFor="bank_name">Bank name</Label>
            <Input id="bank_name" name="bank_name" placeholder="e.g. HDFC Bank" defaultValue={business?.bank_name ?? ""} />
          </div>
          <div>
            <Label htmlFor="bank_account_number">Account number</Label>
            <Input
              id="bank_account_number"
              name="bank_account_number"
              inputMode="numeric"
              pattern="\d{9,18}"
              placeholder="9-18 digits"
              defaultValue={business?.bank_account_number ?? ""}
            />
          </div>
          <div>
            <Label htmlFor="bank_ifsc">IFSC code</Label>
            <Input
              id="bank_ifsc"
              name="bank_ifsc"
              placeholder="e.g. HDFC0001234"
              pattern="[A-Za-z]{4}0[A-Za-z0-9]{6}"
              className="uppercase"
              defaultValue={business?.bank_ifsc ?? ""}
            />
          </div>
        </div>
      </section>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : "Save profile"}
      </Button>
    </form>
  );
}
