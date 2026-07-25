-- Per-business Razorpay credentials, so each business's customers pay directly
-- into that business's own Razorpay/bank account instead of a single
-- platform-wide account. Key secret and webhook secret are stored encrypted
-- (see lib/crypto/secrets.ts) — never stored or returned as plaintext.

alter table businesses
  add column razorpay_key_id text,
  add column razorpay_key_secret_encrypted text,
  add column razorpay_webhook_secret_encrypted text;
