/**
 * Accepts two conventions: the custom `x-cron-secret` header (Render, manual
 * curl calls) and Vercel Cron's own convention (an automatic
 * `Authorization: Bearer <CRON_SECRET>` header on every cron-triggered
 * request when a `CRON_SECRET` env var is set on the project).
 */
export function isAuthorizedCronRequest(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  if (request.headers.get("x-cron-secret") === secret) return true;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}
