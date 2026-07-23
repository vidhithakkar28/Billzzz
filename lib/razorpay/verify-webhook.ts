import { createHmac, timingSafeEqual } from "crypto";

/** Verifies the `x-razorpay-signature` header against the raw request body using the webhook secret (HMAC-SHA256), per Razorpay's webhook signing scheme. */
export function verifyRazorpaySignature(rawBody: string, signature: string, secret: string): boolean {
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  const signatureBuf = Buffer.from(signature, "utf8");
  if (expectedBuf.length !== signatureBuf.length) return false;
  return timingSafeEqual(expectedBuf, signatureBuf);
}
