"use client";

import { useActionState } from "react";
import { recordPayment, type RecordPaymentState } from "@/lib/actions/invoices";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

const initialState: RecordPaymentState = {};

export function RecordPaymentForm({ invoiceId, balanceDue }: { invoiceId: string; balanceDue: number }) {
  const action = recordPayment.bind(null, invoiceId);
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="grid grid-cols-2 gap-3 sm:grid-cols-5 sm:items-end">
      <div className="col-span-2 sm:col-span-1">
        <Label htmlFor="amount" className="text-xs">
          Amount
        </Label>
        <Input id="amount" name="amount" type="number" min="0.01" step="0.01" defaultValue={balanceDue} required />
      </div>
      <div>
        <Label htmlFor="paid_on" className="text-xs">
          Date
        </Label>
        <Input id="paid_on" name="paid_on" type="date" defaultValue={new Date().toISOString().slice(0, 10)} />
      </div>
      <div>
        <Label htmlFor="method" className="text-xs">
          Method
        </Label>
        <Select id="method" name="method" defaultValue="upi">
          <option value="cash">Cash</option>
          <option value="upi">UPI</option>
          <option value="bank_transfer">Bank transfer</option>
          <option value="other">Other</option>
        </Select>
      </div>
      <div className="col-span-2 sm:col-span-1">
        <Label htmlFor="notes" className="text-xs">
          Notes
        </Label>
        <Input id="notes" name="notes" placeholder="Optional" />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Recording..." : "Record payment"}
      </Button>
      {state.error && <p className="col-span-full text-sm text-red-600">{state.error}</p>}
    </form>
  );
}
