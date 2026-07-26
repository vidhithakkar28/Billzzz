import { isValidGstRate } from "./rates";

export interface LineItemInput {
  itemId?: string;
  description: string;
  hsnSacCode: string;
  unit?: string;
  quantity: number;
  rate: number;
  gstRate: number;
}

export interface LineItemResult extends LineItemInput {
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  lineTotal: number;
}

export interface InvoiceCalculationInput {
  businessStateCode: string;
  customerStateCode: string;
  lineItems: LineItemInput[];
}

export interface InvoiceCalculationResult {
  isInterstate: boolean;
  placeOfSupply: string;
  lines: LineItemResult[];
  subtotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  grandTotal: number;
}

/** Rounds to 2 decimal places, avoiding binary floating-point drift (e.g. 1.005 -> 1.01). */
export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Core GST tax-split logic: same state -> CGST+SGST (rate split in half each),
 * different state -> full rate as IGST. This decision must be made per invoice
 * from business vs customer state, per the GST compliance rules in the PRD.
 */
export function calculateInvoice(input: InvoiceCalculationInput): InvoiceCalculationResult {
  const { businessStateCode, customerStateCode, lineItems } = input;

  if (!businessStateCode) throw new Error("businessStateCode is required");
  if (!customerStateCode) throw new Error("customerStateCode is required");

  const isInterstate = businessStateCode !== customerStateCode;

  const lines: LineItemResult[] = lineItems.map((line) => {
    if (!isValidGstRate(line.gstRate)) {
      throw new Error(`Invalid GST rate: ${line.gstRate}`);
    }
    if (line.quantity < 0 || line.rate < 0) {
      throw new Error("Quantity and rate must be non-negative");
    }

    const taxableValue = roundCurrency(line.quantity * line.rate);

    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    if (isInterstate) {
      igst = roundCurrency((taxableValue * line.gstRate) / 100);
    } else {
      const halfRate = line.gstRate / 2;
      cgst = roundCurrency((taxableValue * halfRate) / 100);
      sgst = roundCurrency((taxableValue * halfRate) / 100);
    }

    const lineTotal = roundCurrency(taxableValue + cgst + sgst + igst);

    return { ...line, taxableValue, cgst, sgst, igst, lineTotal };
  });

  const subtotal = roundCurrency(lines.reduce((sum, l) => sum + l.taxableValue, 0));
  const cgstTotal = roundCurrency(lines.reduce((sum, l) => sum + l.cgst, 0));
  const sgstTotal = roundCurrency(lines.reduce((sum, l) => sum + l.sgst, 0));
  const igstTotal = roundCurrency(lines.reduce((sum, l) => sum + l.igst, 0));
  const grandTotal = roundCurrency(subtotal + cgstTotal + sgstTotal + igstTotal);

  return {
    isInterstate,
    placeOfSupply: customerStateCode,
    lines,
    subtotal,
    cgstTotal,
    sgstTotal,
    igstTotal,
    grandTotal,
  };
}
