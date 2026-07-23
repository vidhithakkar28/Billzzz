# GST Invoicing

Standalone GST-compliant invoicing tool for Indian freelancers, consultants, and small businesses. Built per `InvoiceGST_PRD_Workflow.pdf`: invoice creation, CGST/SGST/IGST calculation, PDF generation, email delivery, payment tracking (manual + Razorpay), and a GSTR-1-style export. No ledgers/double-entry accounting — invoicing only.

## Stack

- **Next.js 16** (App Router, TypeScript) on Vercel
- **Supabase** (Postgres + Auth) — one business per login, row-level security scoped to `auth.uid()`
- **@react-pdf/renderer** for invoice PDFs
- **Resend** for emailing invoices
- **Razorpay** Payment Links + webhook for online payment tracking
- **exceljs** for the GSTR-1 Excel export
- **Vitest** for the GST calculation engine and other pure-function tests

## 1. Local setup

```bash
pnpm install
cp .env.example .env.local
```

Fill in `.env.local` (see below), then:

```bash
pnpm dev
```

App runs at http://localhost:3000.

## 2. Create the Supabase project

1. Create a project at [supabase.com](https://supabase.com) (free tier).
2. In **Project Settings → API**, copy:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (server-only, never expose to the client)
3. In the SQL Editor, run `supabase/migrations/0001_init.sql` once. It creates all tables, row-level security policies (multi-tenancy: `businesses.id = auth.users.id`), and two RPCs:
   - `next_invoice_number()` — atomically allocates the next sequential invoice number per business.
   - `get_invoice_for_payment(uuid)` — powers the public `/pay/[invoiceId]` share link without exposing other businesses' data.
4. In **Authentication → Providers**, email/password is enabled by default — no extra config needed for the MVP.

## 3. Configure Resend (email sending)

1. Create an account at [resend.com](https://resend.com), verify a sending domain (or use their test domain while developing).
2. Create an API key → `RESEND_API_KEY`.
3. Set `RESEND_FROM_EMAIL` to a verified sender address.

## 4. Configure Razorpay (optional — online payment links)

1. Create an account at [razorpay.com](https://razorpay.com), grab **test mode** keys from Settings → API Keys → `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`.
2. Add a webhook (Settings → Webhooks) pointing to `https://<your-domain>/api/webhooks/razorpay`, subscribed to the `payment_link.paid` event. Copy the webhook secret → `RAZORPAY_WEBHOOK_SECRET`.
3. If these env vars are unset, the app still works — the "Create Razorpay link" button on an invoice will just error, and manual payment recording covers the rest.

## 5. Environment variables

See `.env.example` for the full list. `CRON_SECRET` is a value you make up — it's the shared secret the two cron routes check for.

## 6. Deploy

- **App**: push to GitHub, import into Vercel, set the same env vars in the Vercel project settings. `NEXT_PUBLIC_APP_URL` should be your production URL (used in email links and Razorpay callback URLs).
- **Cron jobs** (Render free tier, or any scheduler that can hit an HTTPS endpoint with a header):
  - Daily: `POST https://<your-domain>/api/cron/overdue-check` with header `x-cron-secret: <CRON_SECRET>` — flips Sent/Partially Paid invoices past due into Overdue.
  - Daily: `POST https://<your-domain>/api/cron/recurring-invoices` with the same header — clones due recurring invoice templates into new drafts for review.

## Scripts

```bash
pnpm dev      # local dev server
pnpm build    # production build
pnpm lint     # ESLint
pnpm test     # Vitest — GST engine, GSTIN validation, invoice numbering, number-to-words
```

## What's tested vs. not

`pnpm test` fully covers the compliance-critical pure logic (GST tax-split engine, GSTIN format validation, invoice number formatting, INR amount-to-words) with no external dependencies required.

Everything that depends on a live Supabase project, Resend account, or Razorpay keys (auth flows, RLS, PDF rendering in-browser, email delivery, payment webhooks) has **not** been exercised end-to-end in this environment, since none of those accounts exist yet. Once you complete steps 2–4 above, smoke-test the golden path locally with `pnpm dev`: sign up → complete business profile → add a customer and an item → create and finalize an invoice → download the PDF → send the email → record a payment.

## Project structure

```
app/                        Next.js routes (App Router)
  (dashboard)/               Authenticated pages: dashboard, invoices, customers, items, settings, reports
  api/                        API routes: PDF, email send, Razorpay link + webhook, GSTR-1 export, cron jobs
  pay/[invoiceId]/            Public, unauthenticated payment/share page
components/                  UI components (shared kit in components/ui, feature components at top level)
lib/
  gst/                        Tax-split calculation engine, GSTIN validation, state/rate reference data
  actions/                    Server Actions (auth, business, customers, items, invoices)
  supabase/                   Browser/server/service Supabase clients + middleware session refresh
  pdf/                        react-pdf invoice template + renderer
  email/                      Resend integration
  razorpay/                   Razorpay client + webhook signature verification
  export/                     GSTR-1 report builder + Excel writer
supabase/migrations/          SQL schema, RLS policies, RPC functions
tests/                        Vitest unit tests
```
