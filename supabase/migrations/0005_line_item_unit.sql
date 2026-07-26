-- Invoice line items never captured a unit of measurement (KGS, NOS, hrs,
-- etc.) even though the items catalog has one — this backfills it so
-- invoices can show a proper Unit column like a real tax invoice.

alter table invoice_line_items add column unit text not null default 'unit';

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
      'amount_paid', i.amount_paid
    ),
    'business', jsonb_build_object(
      'name', b.name,
      'logo_url', b.logo_url,
      'gstin', b.gstin,
      'address', b.address,
      'bank_account_name', b.bank_account_name,
      'bank_account_number', b.bank_account_number,
      'bank_ifsc', b.bank_ifsc,
      'bank_name', b.bank_name,
      'upi_id', b.upi_id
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
        'unit', li.unit,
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
