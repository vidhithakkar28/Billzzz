export type InvoiceStatus = "draft" | "sent" | "partially_paid" | "paid" | "overdue";
export type PaymentMethod = "cash" | "upi" | "bank_transfer" | "other";
export type RecurrenceInterval = "weekly" | "monthly" | "quarterly" | "yearly";

// Every row/table shape below uses `type` (not `interface`) on purpose: interfaces
// don't structurally satisfy the `Record<string, unknown>` constraint the Supabase
// client's generic Database schema requires, which silently collapses every query's
// inferred type to `never`. This mirrors what `supabase gen types` itself emits.

export type Business = {
  id: string;
  name: string;
  logo_url: string | null;
  gstin: string | null;
  state_code: string;
  address: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  bank_account_name: string | null;
  bank_account_number: string | null;
  bank_ifsc: string | null;
  bank_name: string | null;
  invoice_prefix: string;
  next_invoice_seq: number;
  upi_id: string | null;
  access_until: string;
  plan: string | null;
  created_at: string;
  updated_at: string;
};

export type Customer = {
  id: string;
  business_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  gstin: string | null;
  address: string | null;
  state_code: string;
  created_at: string;
  updated_at: string;
};

export type Item = {
  id: string;
  business_id: string;
  name: string;
  description: string | null;
  hsn_sac_code: string;
  price: number;
  unit: string;
  gst_rate: number;
  created_at: string;
  updated_at: string;
};

export type Invoice = {
  id: string;
  business_id: string;
  customer_id: string;
  invoice_number: string | null;
  status: InvoiceStatus;
  issue_date: string;
  due_date: string | null;
  place_of_supply: string | null;
  is_interstate: boolean;
  notes: string | null;
  subtotal: number;
  cgst_total: number;
  sgst_total: number;
  igst_total: number;
  grand_total: number;
  amount_paid: number;
  is_recurring: boolean;
  recurrence_interval: RecurrenceInterval | null;
  next_recurrence_date: string | null;
  sent_at: string | null;
  created_at: string;
  updated_at: string;
};

export type InvoiceLineItem = {
  id: string;
  invoice_id: string;
  item_id: string | null;
  description: string;
  hsn_sac_code: string;
  unit: string;
  quantity: number;
  rate: number;
  gst_rate: number;
  taxable_value: number;
  cgst: number;
  sgst: number;
  igst: number;
  line_total: number;
  sort_order: number;
};

export type Payment = {
  id: string;
  invoice_id: string;
  amount: number;
  paid_on: string;
  method: PaymentMethod;
  razorpay_payment_id: string | null;
  notes: string | null;
  created_at: string;
};

export type SubscriptionPayment = {
  id: string;
  business_id: string;
  amount: number;
  plan: string | null;
  paid_on: string;
  extends_access_to: string;
  notes: string | null;
  created_at: string;
};

export type InvoiceWithRelations = Invoice & {
  customer: Customer;
  invoice_line_items: InvoiceLineItem[];
  payments: Payment[];
};

export type PublicInvoicePayload = {
  invoice: Pick<
    Invoice,
    | "id"
    | "invoice_number"
    | "status"
    | "issue_date"
    | "due_date"
    | "place_of_supply"
    | "is_interstate"
    | "notes"
    | "subtotal"
    | "cgst_total"
    | "sgst_total"
    | "igst_total"
    | "grand_total"
    | "amount_paid"
  >;
  business: Pick<
    Business,
    "name" | "logo_url" | "gstin" | "address" | "bank_account_name" | "bank_account_number" | "bank_ifsc" | "bank_name" | "upi_id"
  >;
  customer: Pick<Customer, "name" | "gstin" | "address">;
  line_items: Array<
    Pick<
      InvoiceLineItem,
      "description" | "hsn_sac_code" | "unit" | "quantity" | "rate" | "gst_rate" | "taxable_value" | "cgst" | "sgst" | "igst" | "line_total"
    >
  >;
};

// Minimal Database type for the Supabase client generic. Hand-written (not
// `supabase gen types`) — keep in sync with supabase/migrations/*.sql.
export type Database = {
  public: {
    Tables: {
      businesses: { Row: Business; Insert: Partial<Business> & { id: string; name: string; state_code: string }; Update: Partial<Business>; Relationships: [] };
      customers: { Row: Customer; Insert: Partial<Customer> & { business_id: string; name: string; state_code: string }; Update: Partial<Customer>; Relationships: [] };
      items: { Row: Item; Insert: Partial<Item> & { business_id: string; name: string; hsn_sac_code: string; price: number; gst_rate: number }; Update: Partial<Item>; Relationships: [] };
      invoices: { Row: Invoice; Insert: Partial<Invoice> & { business_id: string; customer_id: string }; Update: Partial<Invoice>; Relationships: [] };
      invoice_line_items: { Row: InvoiceLineItem; Insert: Partial<InvoiceLineItem> & { invoice_id: string; description: string; hsn_sac_code: string; quantity: number; rate: number; gst_rate: number }; Update: Partial<InvoiceLineItem>; Relationships: [] };
      payments: { Row: Payment; Insert: Partial<Payment> & { invoice_id: string; amount: number; method: PaymentMethod }; Update: Partial<Payment>; Relationships: [] };
      subscription_payments: { Row: SubscriptionPayment; Insert: Partial<SubscriptionPayment> & { business_id: string; amount: number; extends_access_to: string }; Update: Partial<SubscriptionPayment>; Relationships: [] };
    };
    Views: Record<string, never>;
    Functions: {
      next_invoice_number: { Args: Record<string, never>; Returns: string };
      get_invoice_for_payment: { Args: { p_invoice_id: string }; Returns: PublicInvoicePayload };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
