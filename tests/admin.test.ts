import { describe, expect, it, beforeAll, afterAll } from "vitest";
import { isAdminEmail } from "@/lib/admin";

describe("isAdminEmail", () => {
  const original = process.env.ADMIN_EMAIL;

  beforeAll(() => {
    process.env.ADMIN_EMAIL = "owner@example.com";
  });

  afterAll(() => {
    process.env.ADMIN_EMAIL = original;
  });

  it("matches the configured admin email", () => {
    expect(isAdminEmail("owner@example.com")).toBe(true);
  });

  it("is case-insensitive", () => {
    expect(isAdminEmail("Owner@Example.com")).toBe(true);
  });

  it("rejects a different email", () => {
    expect(isAdminEmail("someone-else@example.com")).toBe(false);
  });

  it("rejects null/undefined", () => {
    expect(isAdminEmail(null)).toBe(false);
    expect(isAdminEmail(undefined)).toBe(false);
  });
});
