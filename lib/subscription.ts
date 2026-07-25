export function hasActiveAccess(accessUntil: string | Date, now: Date = new Date()): boolean {
  return new Date(accessUntil).getTime() > now.getTime();
}

/**
 * Extends a business's access by `extensionDays` from whichever is later:
 * their current access_until, or now. This means renewing early stacks on
 * top of remaining paid time instead of discarding it (renew with 10 days
 * left + a 30-day payment = 40 days left, not 30).
 */
export function computeExtendedAccessUntil(
  currentAccessUntil: string | Date,
  extensionDays: number,
  now: Date = new Date(),
): Date {
  if (extensionDays <= 0) throw new Error("extensionDays must be positive");
  const base = new Date(Math.max(new Date(currentAccessUntil).getTime(), now.getTime()));
  base.setDate(base.getDate() + extensionDays);
  return base;
}
