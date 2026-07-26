"use client";

import { useActionState, useState } from "react";
import { createCustomer, updateCustomer, type CustomerActionState } from "@/lib/actions/customers";
import { isValidGstinFormat } from "@/lib/gst/validate-gstin";
import { stateCodeFromGstin } from "@/lib/gst/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { StateSelect } from "@/components/state-select";
import type { Customer } from "@/types/database";

const initialState: CustomerActionState = {};

export function CustomerForm({ customer }: { customer?: Customer }) {
  const action = customer ? updateCustomer.bind(null, customer.id) : createCustomer;
  const [state, formAction, pending] = useActionState(action, initialState);

  const [gstin, setGstin] = useState(customer?.gstin ?? "");
  const [stateCode, setStateCode] = useState(customer?.state_code ?? "");

  function handleGstinChange(value: string) {
    const upper = value.toUpperCase();
    setGstin(upper);
    if (isValidGstinFormat(upper)) {
      setStateCode(stateCodeFromGstin(upper));
    }
  }

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="name">Customer name *</Label>
          <Input id="name" name="name" required defaultValue={customer?.name} />
        </div>
        <div>
          <Label htmlFor="gstin">GSTIN (blank = B2C)</Label>
          <Input
            id="gstin"
            name="gstin"
            value={gstin}
            onChange={(e) => handleGstinChange(e.target.value)}
            maxLength={15}
          />
          {isValidGstinFormat(gstin) && <p className="mt-1 text-xs text-slate-500">State auto-filled from GSTIN.</p>}
        </div>
        <div>
          <Label htmlFor="state_code">State *</Label>
          <StateSelect
            id="state_code"
            name="state_code"
            required
            value={stateCode}
            onChange={(e) => setStateCode(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" defaultValue={customer?.email ?? ""} />
        </div>
        <div>
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" name="phone" defaultValue={customer?.phone ?? ""} />
        </div>
      </div>
      <div>
        <Label htmlFor="address">Billing address</Label>
        <Textarea id="address" name="address" defaultValue={customer?.address ?? ""} />
      </div>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : customer ? "Save changes" : "Add customer"}
      </Button>
    </form>
  );
}
