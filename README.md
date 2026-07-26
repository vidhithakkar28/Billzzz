# Billzzz

Standalone GST-compliant invoicing tool for Indian freelancers, consultants, and small businesses. Built per `InvoiceGST_PRD_Workflow.pdf`: invoice creation, CGST/SGST/IGST calculation, PDF generation, email delivery, UPI QR payments, WhatsApp sharing, and a GSTR-1-style export. No ledgers/double-entry accounting — invoicing only.

## Stack

- **Next.js 16** (App Router, TypeScript) on Vercel
- **Supabase** (Postgres + Auth) — one business per login, row-level security scoped to `auth.uid()`
- **@react-pdf/renderer** for invoice PDFs
- **Resend** for emailing invoices
- **UPI QR codes + deep links** (`qrcode` package) for online payments — no payment gateway account needed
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
3. In the SQL Editor, run every file in `supabase/migrations/` in order (`0001` through `0004`). `0002` added per-business Razorpay columns, `0003` removes them in favor of a `upi_id` column once the product moved to UPI-based payments, `0004` adds the `access_until`/`plan` billing columns and the `subscription_payments` table (see sections below). Between them the migrations create all tables, row-level security policies (multi-tenancy: `businesses.id = auth.users.id`), and two RPCs:
   - `next_invoice_number()` — atomically allocates the next sequential invoice number per business.
   - `get_invoice_for_payment(uuid)` — powers the public `/pay/[invoiceId]` share link without exposing other businesses' data.
4. In **Authentication → Providers**, email/password is enabled by default — no extra config needed for the MVP.

## 3. Configure Resend (email sending)

1. Create an account at [resend.com](https://resend.com), verify a sending domain (or use their test domain while developing).
2. Create an API key → `RESEND_API_KEY`.
3. Set `RESEND_FROM_EMAIL` to a verified sender address.

## 4. Online payments — UPI, not a payment gateway (important)

This is a **multi-tenant** app, and the product deliberately does *not* integrate a payment gateway (Razorpay, Stripe, etc.) with one shared platform account — that would route every business's customer payments into one account, which is a real legal/settlement problem for a SaaS product, not just a config choice.

Instead, each business sets their own **UPI ID** (e.g. `name@okhdfcbank`) in Settings → Business Profile. No account creation, no KYC, no fees, no env var — it's just a plain text field. From that:
- Every finalized invoice gets a scannable UPI QR code (embedded in the PDF, shown on the invoice detail page, and on the public `/pay/[invoiceId]` page) plus a `upi://pay` deep link that opens the customer's own GPay/PhonePe/Paytm pre-filled with the amount.
- The WhatsApp share message includes the same UPI link directly.

The trade-off vs. a gateway: there's no webhook, so **payments aren't auto-reconciled** — the business still records payment manually (Invoices → Record payment) once they see it land in their bank/UPI app, exactly like recording a cash or bank-transfer payment.

## 5. Admin panel & billing (the SaaS-selling side)

Billzzz-as-a-product has its own billing, separate from the UPI payments businesses collect from *their* customers (section 4). This is deliberately **manual for v1**: no recurring billing gateway, no auto-charging.

- Every business gets a **7-day free trial** starting when they complete their business profile. `businesses.access_until` is the single field that drives it.
- After it lapses, the dashboard **hard-locks** (redirects to `/subscription-expired`) — they see instructions to pay you via UPI and a way to say they've paid.
- You collect that payment yourself (UPI/bank transfer, same as any small vendor), then go to `/admin` — visible only to the login matching `ADMIN_EMAIL` — and hit "Record payment" on that business: amount, plan, how many days to extend. It logs to `subscription_payments` and pushes `access_until` forward (stacks on top of remaining time if they renew early, doesn't discard it).
- The admin's own account is exempt from lockout, so a status bug can never lock you out of your own tool.

Set `ADMIN_EMAIL` to your login email, and `ADMIN_UPI_ID` / `ADMIN_CONTACT_EMAIL` / `ADMIN_CONTACT_WHATSAPP` to whatever you want shown to a business on the trial-expired page.

This intentionally isn't automated recurring billing — that's a real gateway integration (e.g. Razorpay Subscriptions) worth building once you have enough paying customers that manual tracking becomes the bottleneck, not before.

## 6. Environment variables

See `.env.example` for the full list. `CRON_SECRET` is a value you make up — it's the shared secret the two cron routes check for. Nothing UPI-related needs an env var; it's all configured per-business in the app itself.

## 7. Deploy (Vercel)

1. Push this repo to GitHub (already done if you're reading this from the deployed repo).
2. Go to [vercel.com](https://vercel.com) → sign in with GitHub → **Add New → Project** → import this repo. Vercel auto-detects Next.js, no build config needed.
3. Before the first deploy, add every env var from `.env.example` under **Settings → Environment Variables** (paste the real values from your `.env.local`), except:
   - `NEXT_PUBLIC_APP_URL` — you don't know the final URL yet. Deploy once with a placeholder, then once Vercel gives you the real `https://<project>.vercel.app` (or your custom domain), update this var and redeploy (**Deployments → ⋯ → Redeploy**).
4. That's it for cron — `vercel.json` in this repo already declares both cron jobs (daily overdue-check and recurring-invoices). Vercel runs them automatically once deployed; no separate service to configure, unlike Render. It authenticates using your `CRON_SECRET` env var automatically (Vercel's own convention — no extra header setup needed).
5. Each business sets their own UPI ID in-app afterward — nothing payments-related needs setting at the Vercel/env-var level.

Note: Vercel's Hobby (free) tier caps cron jobs to roughly once a day and may limit how many a project can have — both of ours are daily, so this should fit, but check Vercel's current limits if a cron job doesn't fire as expected.

<details>
<summary>Alternative: deploy on Render instead</summary>

This repo also includes a [`render.yaml`](render.yaml) Blueprint if you'd rather use Render.

1. In the Render dashboard: **New → Blueprint**, connect the repo. Render reads `render.yaml` and proposes three services: `billzzz` (web), `billzzz-overdue-check` and `billzzz-recurring-invoices` (cron jobs).
2. It'll prompt you for every `sync: false` env var per service. For `billzzz` (the web service), fill in the same values as `.env.local`, except:
   - `NEXT_PUBLIC_APP_URL` — leave a placeholder for the first deploy, then update it to the real `https://billzzz-xxxx.onrender.com` once live, and redeploy.
3. For the two cron job services, set `APP_URL` to that same production URL and `CRON_SECRET` to the identical value used on the web service.

Render's free web service tier spins down after periods of inactivity — the first request after idling will be slow (cold start) while it spins back up. Vercel's serverless functions don't have this problem, which is part of why it's the primary path now.

</details>

## Scripts

```bash
pnpm dev      # local dev server
pnpm build    # production build
pnpm lint     # ESLint
pnpm test     # Vitest — GST engine, GSTIN validation, invoice numbering, number-to-words
```

## What's tested vs. not

`pnpm test` fully covers the compliance-critical pure logic (GST tax-split engine, GSTIN format validation, invoice number formatting, INR amount-to-words) with no external dependencies required.

Everything that depends on a live Supabase project or Resend account (auth flows, RLS, PDF rendering in-browser, email delivery) has been smoke-tested against real data, not just synthetic pings — see the conversation history for specifics. The golden path: sign up → complete business profile (with a UPI ID) → add a customer and an item → create and finalize an invoice → download the PDF (has the UPI QR) → send the email → share via WhatsApp → record a payment.

## Project structure

```
app/                        Next.js routes (App Router)
  (dashboard)/               Authenticated pages: dashboard, invoices, customers, items, settings, reports
  admin/                      Admin-only page (ADMIN_EMAIL match): all businesses, access status, record payment
  subscription-expired/       Hard-lockout page shown once trial/paid access lapses
  api/                        API routes: PDF, email send, UPI QR image, GSTR-1 export, cron jobs
  pay/[invoiceId]/            Public, unauthenticated payment/share page (UPI QR + bank details)
components/                  UI components (shared kit in components/ui, feature components at top level)
lib/
  gst/                        Tax-split calculation engine, GSTIN validation, state/rate reference data
  actions/                    Server Actions (auth, business, customers, items, invoices, admin)
  supabase/                   Browser/server/service Supabase clients + middleware session refresh
  pdf/                        react-pdf invoice template + renderer
  email/                      Resend integration
  upi.ts / upi-qr.ts           UPI VPA validation + deep-link builder (client-safe) / QR PNG generation (server-only)
  admin.ts / subscription.ts   Admin email check / trial+billing access-date math
  export/                     GSTR-1 report builder + Excel writer
supabase/migrations/          SQL schema, RLS policies, RPC functions
tests/                        Vitest unit tests
```
