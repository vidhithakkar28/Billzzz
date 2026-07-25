import { describe, expect, it } from "vitest";
import { hasActiveAccess, computeExtendedAccessUntil } from "@/lib/subscription";

describe("hasActiveAccess", () => {
  const now = new Date("2026-07-26T00:00:00Z");

  it("returns true when access_until is in the future", () => {
    expect(hasActiveAccess("2026-08-01T00:00:00Z", now)).toBe(true);
  });

  it("returns false when access_until is in the past", () => {
    expect(hasActiveAccess("2026-07-01T00:00:00Z", now)).toBe(false);
  });

  it("returns false when access_until is exactly now", () => {
    expect(hasActiveAccess(now, now)).toBe(false);
  });
});

describe("computeExtendedAccessUntil", () => {
  const now = new Date("2026-07-26T00:00:00Z");

  it("extends from now when the current access has already expired", () => {
    const result = computeExtendedAccessUntil("2026-07-01T00:00:00Z", 30, now);
    expect(result.toISOString().slice(0, 10)).toBe("2026-08-25");
  });

  it("stacks on top of remaining access instead of discarding it", () => {
    const result = computeExtendedAccessUntil("2026-08-05T00:00:00Z", 30, now);
    expect(result.toISOString().slice(0, 10)).toBe("2026-09-04");
  });

  it("throws for a non-positive extension", () => {
    expect(() => computeExtendedAccessUntil("2026-08-05T00:00:00Z", 0, now)).toThrow();
    expect(() => computeExtendedAccessUntil("2026-08-05T00:00:00Z", -5, now)).toThrow();
  });
});
