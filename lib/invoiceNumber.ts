/** Formats a sequential counter into the final invoice number string, e.g. ("INV-", 7) -> "INV-0007". */
export function formatInvoiceNumber(prefix: string, sequence: number, padLength = 4): string {
  if (sequence < 1) throw new Error("sequence must be >= 1");
  return `${prefix}${String(sequence).padStart(padLength, "0")}`;
}
