import { describe, expect, it } from "vitest";
import { formatInvoiceNumber } from "@/lib/invoiceNumber";

describe("formatInvoiceNumber", () => {
  it("pads the sequence to 4 digits by default", () => {
    expect(formatInvoiceNumber("INV-", 7)).toBe("INV-0007");
  });

  it("does not truncate a sequence longer than the pad length", () => {
    expect(formatInvoiceNumber("INV-", 123456)).toBe("INV-123456");
  });

  it("supports a custom pad length", () => {
    expect(formatInvoiceNumber("A", 3, 2)).toBe("A03");
  });

  it("throws for a sequence below 1", () => {
    expect(() => formatInvoiceNumber("INV-", 0)).toThrow();
  });
});
