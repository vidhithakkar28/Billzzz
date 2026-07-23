import { describe, expect, it } from "vitest";
import { calculateInvoice, roundCurrency } from "@/lib/gst/calculate";

describe("calculateInvoice", () => {
  it("splits into CGST+SGST for intrastate transactions", () => {
    const result = calculateInvoice({
      businessStateCode: "27", // Maharashtra
      customerStateCode: "27",
      lineItems: [
        { description: "Consulting", hsnSacCode: "9983", quantity: 2, rate: 1000, gstRate: 18 },
      ],
    });

    expect(result.isInterstate).toBe(false);
    expect(result.lines[0].taxableValue).toBe(2000);
    expect(result.lines[0].cgst).toBe(180);
    expect(result.lines[0].sgst).toBe(180);
    expect(result.lines[0].igst).toBe(0);
    expect(result.grandTotal).toBe(2360);
  });

  it("applies full rate as IGST for interstate transactions", () => {
    const result = calculateInvoice({
      businessStateCode: "27", // Maharashtra
      customerStateCode: "29", // Karnataka
      lineItems: [
        { description: "Consulting", hsnSacCode: "9983", quantity: 1, rate: 1000, gstRate: 18 },
      ],
    });

    expect(result.isInterstate).toBe(true);
    expect(result.lines[0].cgst).toBe(0);
    expect(result.lines[0].sgst).toBe(0);
    expect(result.lines[0].igst).toBe(180);
    expect(result.grandTotal).toBe(1180);
  });

  it("sums multiple line items with different rates correctly", () => {
    const result = calculateInvoice({
      businessStateCode: "07",
      customerStateCode: "07",
      lineItems: [
        { description: "A", hsnSacCode: "1001", quantity: 3, rate: 100, gstRate: 5 },
        { description: "B", hsnSacCode: "1002", quantity: 1, rate: 500, gstRate: 12 },
      ],
    });

    expect(result.subtotal).toBe(800);
    expect(result.cgstTotal).toBe(roundCurrency(300 * 0.025 + 500 * 0.06));
    expect(result.sgstTotal).toBe(roundCurrency(300 * 0.025 + 500 * 0.06));
    expect(result.grandTotal).toBe(roundCurrency(800 + result.cgstTotal + result.sgstTotal));
  });

  it("handles a zero-rated (0%) line item", () => {
    const result = calculateInvoice({
      businessStateCode: "07",
      customerStateCode: "19",
      lineItems: [{ description: "Exempt", hsnSacCode: "0001", quantity: 1, rate: 100, gstRate: 0 }],
    });

    expect(result.lines[0].igst).toBe(0);
    expect(result.grandTotal).toBe(100);
  });

  it("rejects an invalid GST rate", () => {
    expect(() =>
      calculateInvoice({
        businessStateCode: "07",
        customerStateCode: "07",
        lineItems: [{ description: "Bad", hsnSacCode: "0001", quantity: 1, rate: 100, gstRate: 15 }],
      }),
    ).toThrow();
  });

  it("rejects negative quantity or rate", () => {
    expect(() =>
      calculateInvoice({
        businessStateCode: "07",
        customerStateCode: "07",
        lineItems: [{ description: "Bad", hsnSacCode: "0001", quantity: -1, rate: 100, gstRate: 18 }],
      }),
    ).toThrow();
  });

  it("avoids floating point drift on rounding", () => {
    expect(roundCurrency(1.005)).toBe(1.01);
    expect(roundCurrency(10.1 + 20.2)).toBe(30.3);
  });
});
