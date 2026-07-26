"use client";

import { useActionState, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { saveInvoiceDraft, type InvoiceActionState } from "@/lib/actions/invoices";
import { calculateInvoice } from "@/lib/gst/calculate";
import { emptyLine, type InvoiceFormLine } from "@/lib/invoice-form-types";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { GstRateSelect } from "@/components/gst-rate-select";
import type { Customer, Invoice, InvoiceLineItem, Item } from "@/types/database";

const initialState: InvoiceActionState = {};

interface Props {
  businessStateCode: string;
  customers: Customer[];
  items: Item[];
  invoice?: Invoice;
  existingLines?: InvoiceLineItem[];
}

export function InvoiceForm({ businessStateCode, customers, items, invoice, existingLines }: Props) {
  const action = saveInvoiceDraft.bind(null, invoice?.id ?? null);
  const [state, formAction, pending] = useActionState(action, initialState);

  const [customerId, setCustomerId] = useState(invoice?.customer_id ?? "");
  const [dueDate, setDueDate] = useState(invoice?.due_date ?? "");
  const [notes, setNotes] = useState(invoice?.notes ?? "");
  const [isRecurring, setIsRecurring] = useState(invoice?.is_recurring ?? false);
  const [recurrenceInterval, setRecurrenceInterval] = useState(invoice?.recurrence_interval ?? "monthly");
  const [lines, setLines] = useState<InvoiceFormLine[]>(
    existingLines && existingLines.length > 0
      ? existingLines.map((l) => ({
          itemId: l.item_id ?? undefined,
          description: l.description,
          hsnSacCode: l.hsn_sac_code,
          unit: l.unit,
          quantity: Number(l.quantity),
          rate: Number(l.rate),
          gstRate: Number(l.gst_rate),
        }))
      : [emptyLine()],
  );

  const selectedCustomer = customers.find((c) => c.id === customerId);

  const calc = useMemo(() => {
    if (!selectedCustomer) return null;
    const validLines = lines.filter((l) => l.description && l.hsnSacCode && l.quantity > 0);
    if (validLines.length === 0) return null;
    try {
      return calculateInvoice({
        businessStateCode,
        customerStateCode: selectedCustomer.state_code,
        lineItems: validLines,
      });
    } catch {
      return null;
    }
  }, [businessStateCode, selectedCustomer, lines]);

  function updateLine(index: number, patch: Partial<InvoiceFormLine>) {
    setLines((prev) => prev.map((l, i) => (i === index ? { ...l, ...patch } : l)));
  }

  function addLine() {
    setLines((prev) => [...prev, emptyLine()]);
  }

  function removeLine(index: number) {
    setLines((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  }

  function applyCatalogItem(index: number, itemId: string) {
    const item = items.find((i) => i.id === itemId);
    if (!item) return;
    updateLine(index, {
      itemId: item.id,
      description: item.name,
      hsnSacCode: item.hsn_sac_code,
      unit: item.unit,
      rate: Number(item.price),
      gstRate: Number(item.gst_rate),
    });
  }

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="line_items" value={JSON.stringify(lines)} readOnly />

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="customer_id">Customer *</Label>
          <Select
            id="customer_id"
            name="customer_id"
            required
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
          >
            <option value="">Select customer...</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="due_date">Due date</Label>
          <Input
            id="due_date"
            name="due_date"
            type="date"
            value={dueDate ?? ""}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </div>
        <div className="flex items-end">
          {selectedCustomer && (
            <p className="text-xs text-slate-500">
              {calc?.isInterstate ? "Interstate — IGST applies" : "Intrastate — CGST + SGST applies"}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label className="mb-0">Line items *</Label>
          <Button type="button" variant="outline" size="sm" onClick={addLine}>
            <Plus className="h-4 w-4" /> Add line
          </Button>
        </div>

        <div className="space-y-3">
          {lines.map((line, index) => (
            <div key={index} className="grid grid-cols-12 gap-2 rounded-md border border-slate-200 p-3">
              <div className="col-span-12 sm:col-span-2">
                <Label className="text-xs">Catalog item</Label>
                <Select value={line.itemId ?? ""} onChange={(e) => applyCatalogItem(index, e.target.value)}>
                  <option value="">Custom...</option>
                  {items.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="col-span-12 sm:col-span-3">
                <Label className="text-xs">Description *</Label>
                <Input
                  value={line.description}
                  onChange={(e) => updateLine(index, { description: e.target.value })}
                  required
                />
              </div>
              <div className="col-span-4 sm:col-span-2">
                <Label className="text-xs">HSN/SAC *</Label>
                <Input
                  value={line.hsnSacCode}
                  onChange={(e) => updateLine(index, { hsnSacCode: e.target.value })}
                  required
                />
              </div>
              <div className="col-span-4 sm:col-span-1">
                <Label className="text-xs">Unit</Label>
                <Input
                  value={line.unit}
                  placeholder="unit"
                  onChange={(e) => updateLine(index, { unit: e.target.value })}
                />
              </div>
              <div className="col-span-4 sm:col-span-1">
                <Label className="text-xs">Qty *</Label>
                <Input
                  type="number"
                  min="0"
                  step="1"
                  value={line.quantity}
                  onChange={(e) => updateLine(index, { quantity: Number(e.target.value) })}
                  required
                />
              </div>
              <div className="col-span-6 sm:col-span-1">
                <Label className="text-xs">Rate *</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={line.rate}
                  onChange={(e) => updateLine(index, { rate: Number(e.target.value) })}
                  required
                />
              </div>
              <div className="col-span-4 sm:col-span-1">
                <Label className="text-xs">GST</Label>
                <GstRateSelect
                  value={line.gstRate}
                  onChange={(e) => updateLine(index, { gstRate: Number(e.target.value) })}
                />
              </div>
              <div className="col-span-2 sm:col-span-1 flex items-end justify-end">
                <Button type="button" variant="ghost" size="icon" onClick={() => removeLine(index)}>
                  <Trash2 className="h-4 w-4 text-slate-500" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <Label htmlFor="notes">Notes / terms</Label>
        <Textarea id="notes" name="notes" value={notes ?? ""} onChange={(e) => setNotes(e.target.value)} />
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-md border border-slate-200 p-3">
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            name="is_recurring"
            checked={isRecurring}
            onChange={(e) => setIsRecurring(e.target.checked)}
          />
          Make this a recurring invoice template
        </label>
        {isRecurring && (
          <div>
            <Label htmlFor="recurrence_interval" className="text-xs">
              Repeats
            </Label>
            <Select
              id="recurrence_interval"
              name="recurrence_interval"
              value={recurrenceInterval ?? "monthly"}
              onChange={(e) => setRecurrenceInterval(e.target.value as typeof recurrenceInterval)}
            >
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
              <option value="yearly">Yearly</option>
            </Select>
          </div>
        )}
        <p className="text-xs text-slate-400">
          After finalizing, a new draft copy is generated automatically each period for you to review and send.
        </p>
      </div>

      {calc && (
        <div className="ml-auto max-w-xs space-y-1 rounded-md border border-slate-200 p-4 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">Subtotal</span>
            <span className="text-slate-900">{formatCurrency(calc.subtotal)}</span>
          </div>
          {calc.isInterstate ? (
            <div className="flex justify-between">
              <span className="text-slate-500">IGST</span>
              <span className="text-slate-900">{formatCurrency(calc.igstTotal)}</span>
            </div>
          ) : (
            <>
              <div className="flex justify-between">
                <span className="text-slate-500">CGST</span>
                <span className="text-slate-900">{formatCurrency(calc.cgstTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">SGST</span>
                <span className="text-slate-900">{formatCurrency(calc.sgstTotal)}</span>
              </div>
            </>
          )}
          <div className="flex justify-between border-t border-slate-200 pt-1 font-semibold text-slate-900">
            <span>Total</span>
            <span>{formatCurrency(calc.grandTotal)}</span>
          </div>
        </div>
      )}

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : "Save draft"}
      </Button>
    </form>
  );
}
