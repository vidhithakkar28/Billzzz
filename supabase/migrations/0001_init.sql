-- GST Invoicing MVP schema.
-- One business per authenticated user: businesses.id = auth.users.id, so every
-- RLS policy on child tables is simply "business_id = auth.uid()".

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table businesses (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  logo_url text,
  gstin text,
  state_code text not null,
  address text,
  contact_email text,
  contact_phone text,
  bank_account_name text,
  bank_account_number text,
  bank_ifsc text,
  bank_name text,
  invoice_prefix text not null default 'INV-',
  next_invoice_seq integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table customers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses (id) on delete cascade,
  name text not null,
  email text,
  phone text,
  gstin text,
  address text,
  state_code text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses (id) on delete cascade,
  name text not null,
  description text,
  hsn_sac_code text not null,
  price numeric(12, 2) not null check (price >= 0),
  unit text not null default 'unit',
  gst_rate numeric(4, 2) not null check (gst_rate in (0, 5, 12, 18, 28)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table invoices (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses (id) on delete cascade,
  customer_id uuid not null references customers (id) on delete restrict,
  invoice_number text,
  status text not null default 'draft'
    check (status in ('draft', 'sent', 'partially_paid', 'paid', 'overdue')),
  issue_date date not null default current_date,
  due_date date,
  place_of_supply text,
  is_interstate boolean not null default false,
  notes text,
  subtotal numeric(12, 2) not null default 0,
  cgst_total numeric(12, 2) not null default 0,
  sgst_total numeric(12, 2) not null default 0,
  igst_total numeric(12, 2) not null default 0,
  grand_total numeric(12, 2) not null default 0,
  amount_paid numeric(12, 2) not null default 0,
  razorpay_payment_link_id text,
  razorpay_payment_link_url text,
  is_recurring boolean not null default false,
  recurrence_interval text check (recurrence_interval in ('weekly', 'monthly', 'quarterly', 'yearly')),
  next_recurrence_date date,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, invoice_number)
);

create table invoice_line_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references invoices (id) on delete cascade,
  item_id uuid references items (id) on delete set null,
  description text not null,
  hsn_sac_code text not null,
  quantity numeric(12, 2) not null check (quantity >= 0),
  rate numeric(12, 2) not null check (rate >= 0),
  gst_rate numeric(4, 2) not null check (gst_rate in (0, 5, 12, 18, 28)),
  taxable_value numeric(12, 2) not null default 0,
  cgst numeric(12, 2) not null default 0,
  sgst numeric(12, 2) not null default 0,
  igst numeric(12, 2) not null default 0,
  line_total numeric(12, 2) not null default 0,
  sort_order integer not null default 0
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references invoices (id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  paid_on date not null default current_date,
  method text not null check (method in ('cash', 'upi', 'bank_transfer', 'razorpay', 'other')),
  razorpay_payment_id text,
  notes text,
  created_at timestamptz not null default now()
);

create index idx_customers_business_id on customers (business_id);
create index idx_items_business_id on items (business_id);
create index idx_invoices_business_id on invoices (business_id);
create index idx_invoices_customer_id on invoices (customer_id);
create index idx_invoices_status on invoices (business_id, status);
create index idx_invoice_line_items_invoice_id on invoice_line_items (invoice_id);
create index idx_payments_invoice_id on payments (invoice_id);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------

create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_businesses_updated_at before update on businesses
  for each row execute function set_updated_at();
create trigger trg_customers_updated_at before update on customers
  for each row execute function set_updated_at();
create trigger trg_items_updated_at before update on items
  for each row execute function set_updated_at();
create trigger trg_invoices_updated_at before update on invoices
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- Row-level security (multi-tenancy: one business per auth user)
-- ---------------------------------------------------------------------------

alter table businesses enable row level security;
alter table customers enable row level security;
alter table items enable row level security;
alter table invoices enable row level security;
alter table invoice_line_items enable row level security;
alter table payments enable row level security;

create policy "businesses_self_select" on businesses for select using (id = auth.uid());
create policy "businesses_self_insert" on businesses for insert with check (id = auth.uid());
create policy "businesses_self_update" on businesses for update using (id = auth.uid());

create policy "customers_owner_all" on customers for all
  using (business_id = auth.uid()) with check (business_id = auth.uid());

create policy "items_owner_all" on items for all
  using (business_id = auth.uid()) with check (business_id = auth.uid());

create policy "invoices_owner_all" on invoices for all
  using (business_id = auth.uid()) with check (business_id = auth.uid());

create policy "invoice_line_items_owner_all" on invoice_line_items for all
  using (invoice_id in (select id from invoices where business_id = auth.uid()))
  with check (invoice_id in (select id from invoices where business_id = auth.uid()));

create policy "payments_owner_all" on payments for all
  using (invoice_id in (select id from invoices where business_id = auth.uid()))
  with check (invoice_id in (select id from invoices where business_id = auth.uid()));

-- ---------------------------------------------------------------------------
-- RPCs
-- ---------------------------------------------------------------------------

-- Atomically allocates the next sequential invoice number for the calling
-- user's business. A single UPDATE...RETURNING is row-locked by Postgres,
-- so concurrent finalizations cannot produce duplicate/gapped numbers.
create or replace function next_invoice_number()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prefix text;
  v_seq integer;
begin
  update businesses
  set next_invoice_seq = next_invoice_seq + 1
  where id = auth.uid()
  returning invoice_prefix, next_invoice_seq - 1 into v_prefix, v_seq;

  if v_prefix is null then
    raise exception 'Business profile not found for current user';
  end if;

  return v_prefix || lpad(v_seq::text, 4, '0');
end;
$$;

-- Read-only, unauthenticated access to a single non-draft invoice for the
-- public payment/share link (/pay/[invoiceId]). Bypasses RLS deliberately —
-- the invoice UUID itself is the access token, same model as Stripe payment
-- links. Never exposes other businesses' data because it takes one exact id.
create or replace function get_invoice_for_payment(p_invoice_id uuid)
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
  select jsonb_build_object(
    'invoice', jsonb_build_object(
      'id', i.id,
      'invoice_number', i.invoice_number,
      'status', i.status,
      'issue_date', i.issue_date,
      'due_date', i.due_date,
      'place_of_supply', i.place_of_supply,
      'is_interstate', i.is_interstate,
      'notes', i.notes,
      'subtotal', i.subtotal,
      'cgst_total', i.cgst_total,
      'sgst_total', i.sgst_total,
      'igst_total', i.igst_total,
      'grand_total', i.grand_total,
      'amount_paid', i.amount_paid,
      'razorpay_payment_link_url', i.razorpay_payment_link_url
    ),
    'business', jsonb_build_object(
      'name', b.name,
      'logo_url', b.logo_url,
      'gstin', b.gstin,
      'address', b.address,
      'bank_account_name', b.bank_account_name,
      'bank_account_number', b.bank_account_number,
      'bank_ifsc', b.bank_ifsc,
      'bank_name', b.bank_name
    ),
    'customer', jsonb_build_object(
      'name', c.name,
      'gstin', c.gstin,
      'address', c.address
    ),
    'line_items', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'description', li.description,
        'hsn_sac_code', li.hsn_sac_code,
        'quantity', li.quantity,
        'rate', li.rate,
        'gst_rate', li.gst_rate,
        'taxable_value', li.taxable_value,
        'cgst', li.cgst,
        'sgst', li.sgst,
        'igst', li.igst,
        'line_total', li.line_total
      ) order by li.sort_order), '[]'::jsonb)
      from invoice_line_items li
      where li.invoice_id = i.id
    )
  )
  from invoices i
  join businesses b on b.id = i.business_id
  join customers c on c.id = i.customer_id
  where i.id = p_invoice_id
    and i.status != 'draft';
$$;

grant execute on function get_invoice_for_payment(uuid) to anon, authenticated;
grant execute on function next_invoice_number() to authenticated;
