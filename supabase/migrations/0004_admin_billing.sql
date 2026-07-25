-- Subscription/billing tracking for Billzzz-as-a-SaaS itself (separate from
-- the UPI payments businesses collect from *their* customers). v1 is manual:
-- the admin collects payment out-of-band (UPI/bank transfer) and records it
-- here; access_until is the single field that drives the hard-lockout check.
-- Defaulting to now() + 7 days (evaluated per-row) gives every existing
-- business a fresh trial window as of this migration, not a retroactively
-- expired one based on their original signup date.

alter table businesses
  add column access_until timestamptz not null default (now() + interval '7 days'),
  add column plan text;

create table subscription_payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses (id) on delete cascade,
  amount numeric(10, 2) not null default 0,
  plan text,
  paid_on date not null default current_date,
  extends_access_to timestamptz not null,
  notes text,
  created_at timestamptz not null default now()
);

create index idx_subscription_payments_business_id on subscription_payments (business_id);

alter table subscription_payments enable row level security;
-- Deliberately no policies granting anon/authenticated access — this table
-- is only ever read/written by the service-role client from admin-gated
-- server actions (lib/actions/admin.ts), never from a business's own
-- session. Regular businesses should not be able to see billing internals
-- for themselves or anyone else via the client SDK.
