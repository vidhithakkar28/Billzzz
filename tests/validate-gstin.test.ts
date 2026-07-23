import { describe, expect, it } from "vitest";
import { isValidGstinFormat } from "@/lib/gst/validate-gstin";

describe("isValidGstinFormat", () => {
  it("accepts a well-formed GSTIN", () => {
    expect(isValidGstinFormat("27AAPFU0939F1ZV")).toBe(true);
  });

  it("rejects an empty string", () => {
    expect(isValidGstinFormat("")).toBe(false);
  });

  it("rejects wrong length", () => {
    expect(isValidGstinFormat("27AAPFU0939F1Z")).toBe(false);
  });

  it("rejects a GSTIN missing the mandatory 'Z' literal", () => {
    expect(isValidGstinFormat("27AAPFU0939F1AV")).toBe(false);
  });

  it("is case-insensitive on lowercase input", () => {
    expect(isValidGstinFormat("27aapfu0939f1zv")).toBe(true);
  });
});
