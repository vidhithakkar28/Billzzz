"use client";

import { useActionState } from "react";
import { recordSubscriptionPayment, type RecordPaymentState } from "@/lib/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

const initialState: RecordPaymentState = {};

export function RecordPaymentForm({ businessId }: { businessId: string }) {
  const action = recordSubscriptionPayment.bind(null, businessId);
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-2">
      <div>
        <label className="text-xs text-slate-500">Amount (₹)</label>
        <Input name="amount" type="number" min="0" step="1" defaultValue={299} className="h-8 w-24 text-xs" />
      </div>
      <div>
        <label className="text-xs text-slate-500">Extend by (days)</label>
        <Input name="extension_days" type="number" min="1" step="1" defaultValue={30} className="h-8 w-24 text-xs" />
      </div>
      <div>
        <label className="text-xs text-slate-500">Plan</label>
        <Select name="plan" defaultValue="Freelancer" className="h-8 text-xs">
          <option value="Freelancer">Freelancer</option>
          <option value="Small Business">Small Business</option>
          <option value="Custom">Custom</option>
        </Select>
      </div>
      <div className="min-w-32 flex-1">
        <label className="text-xs text-slate-500">Notes</label>
        <Input name="notes" placeholder="Optional" className="h-8 text-xs" />
      </div>
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Saving..." : "Record payment"}
      </Button>
      {state.error && <p className="w-full text-xs text-red-600">{state.error}</p>}
      {state.success && <p className="w-full text-xs text-emerald-700">{state.success}</p>}
    </form>
  );
}
