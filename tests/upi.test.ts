import { describe, expect, it } from "vitest";
import { isValidVpa, buildUpiUri } from "@/lib/upi";
import { generateUpiQrDataUrl } from "@/lib/upi-qr";

describe("isValidVpa", () => {
  it("accepts a typical VPA", () => {
    expect(isValidVpa("name@okhdfcbank")).toBe(true);
  });

  it("accepts a phone-number-style VPA", () => {
    expect(isValidVpa("9876543210@ybl")).toBe(true);
  });

  it("rejects a string with no @", () => {
    expect(isValidVpa("notavpa")).toBe(false);
  });

  it("rejects an empty string", () => {
    expect(isValidVpa("")).toBe(false);
  });

  it("rejects a handle that is only one character", () => {
    expect(isValidVpa("name@a")).toBe(false);
  });
});

describe("buildUpiUri", () => {
  it("builds a well-formed upi:// deep link", () => {
    const uri = buildUpiUri({ vpa: "biz@okhdfcbank", payeeName: "Acme Co", amount: 1234.5, note: "Invoice INV-0001" });
    expect(uri.startsWith("upi://pay?")).toBe(true);
    const params = new URLSearchParams(uri.split("?")[1]);
    expect(params.get("pa")).toBe("biz@okhdfcbank");
    expect(params.get("pn")).toBe("Acme Co");
    expect(params.get("am")).toBe("1234.50");
    expect(params.get("cu")).toBe("INR");
    expect(params.get("tn")).toBe("Invoice INV-0001");
  });

  it("formats whole-rupee amounts with two decimal places", () => {
    const uri = buildUpiUri({ vpa: "a@b", payeeName: "X", amount: 500, note: "n" });
    const params = new URLSearchParams(uri.split("?")[1]);
    expect(params.get("am")).toBe("500.00");
  });
});

describe("generateUpiQrDataUrl", () => {
  it("returns a PNG data URL", async () => {
    const uri = buildUpiUri({ vpa: "a@b", payeeName: "X", amount: 100, note: "test" });
    const dataUrl = await generateUpiQrDataUrl(uri);
    expect(dataUrl.startsWith("data:image/png;base64,")).toBe(true);
  });
});
