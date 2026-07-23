import { describe, expect, it } from "vitest";
import { amountToWordsINR } from "@/lib/numberToWords";

describe("amountToWordsINR", () => {
  it("converts a simple whole number", () => {
    expect(amountToWordsINR(500)).toBe("Rupees Five Hundred Only");
  });

  it("converts an amount with paise", () => {
    expect(amountToWordsINR(1234.56)).toBe(
      "Rupees One Thousand Two Hundred Thirty Four and Fifty Six Paise Only",
    );
  });

  it("handles lakhs and crores (Indian numbering system)", () => {
    expect(amountToWordsINR(12345678)).toBe(
      "Rupees One Crore Twenty Three Lakh Forty Five Thousand Six Hundred Seventy Eight Only",
    );
  });

  it("handles zero", () => {
    expect(amountToWordsINR(0)).toBe("Rupees Zero Only");
  });

  it("omits paise clause when there are no paise", () => {
    expect(amountToWordsINR(100.0)).not.toContain("Paise");
  });
});
