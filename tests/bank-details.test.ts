import { describe, expect, it } from "vitest";
import { isValidAccountHolderName, isValidBankName, isValidAccountNumber, isValidIfsc } from "@/lib/bank-details";

describe("isValidAccountHolderName", () => {
  it("accepts a normal full name", () => {
    expect(isValidAccountHolderName("Ramesh Shantilal")).toBe(true);
  });

  it("accepts a name with punctuation", () => {
    expect(isValidAccountHolderName("Mary O'Brien-Smith")).toBe(true);
  });

  it("rejects keyboard-mashed single-word test data", () => {
    expect(isValidAccountHolderName("yhffgjhmb")).toBe(false);
  });

  it("rejects a name containing digits", () => {
    expect(isValidAccountHolderName("Ramesh 123")).toBe(false);
  });

  it("rejects an empty string", () => {
    expect(isValidAccountHolderName("")).toBe(false);
  });
});

describe("isValidBankName", () => {
  it("accepts common real bank names", () => {
    expect(isValidBankName("HDFC Bank")).toBe(true);
    expect(isValidBankName("State Bank of India")).toBe(true);
  });

  it("rejects keyboard-mashed single-word test data", () => {
    expect(isValidBankName("frtbn")).toBe(false);
  });
});

describe("isValidAccountNumber", () => {
  it("accepts a plausible-length numeric account number", () => {
    expect(isValidAccountNumber("123456789012")).toBe(true);
  });

  it("rejects non-numeric characters", () => {
    expect(isValidAccountNumber("12345abcd678")).toBe(false);
  });

  it("rejects a too-short number", () => {
    expect(isValidAccountNumber("12345")).toBe(false);
  });

  it("rejects a too-long number", () => {
    expect(isValidAccountNumber("1234567890123456789")).toBe(false);
  });
});

describe("isValidIfsc", () => {
  it("accepts a well-formed IFSC code", () => {
    expect(isValidIfsc("HDFC0001234")).toBe(true);
  });

  it("is case-insensitive", () => {
    expect(isValidIfsc("hdfc0001234")).toBe(true);
  });

  it("rejects garbage test data", () => {
    expect(isValidIfsc("09iohjgytu")).toBe(false);
  });

  it("rejects a code missing the reserved '0' in the 5th position", () => {
    expect(isValidIfsc("HDFC1001234")).toBe(false);
  });

  it("rejects the wrong length", () => {
    expect(isValidIfsc("HDFC001234")).toBe(false);
  });
});
