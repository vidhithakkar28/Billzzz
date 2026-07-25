"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Mail, Link2, Check, MessageCircle, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildUpiUri } from "@/lib/upi";
import { formatCurrency } from "@/lib/utils";

/** Normalizes an Indian phone number for a wa.me deep link (assumes +91 if no country code is present). */
function toWhatsAppNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function InvoiceActions({
  invoiceId,
  customerEmail,
  customerPhone,
  invoiceNumber,
  grandTotal,
  balanceDue,
  shareUrl,
  businessName,
  upiId,
}: {
  invoiceId: string;
  customerEmail: string | null;
  customerPhone: string | null;
  invoiceNumber: string | null;
  grandTotal: number;
  balanceDue: number;
  shareUrl: string;
  businessName: string;
  upiId: string | null;
}) {
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [upiCopied, setUpiCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);

  async function handleSendEmail() {
    setSending(true);
    setSendResult(null);
    try {
      const res = await fetch(`/api/invoices/${invoiceId}/send`, { method: "POST" });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Failed to send email");
      setSendResult("Email sent.");
      router.refresh();
    } catch (e) {
      setSendResult(e instanceof Error ? e.message : "Failed to send email");
    } finally {
      setSending(false);
    }
  }

  async function handleCopyShareLink() {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const upiUri =
    upiId && balanceDue > 0
      ? buildUpiUri({
          vpa: upiId,
          payeeName: businessName,
          amount: balanceDue,
          note: `Invoice ${invoiceNumber ?? ""}`.trim(),
        })
      : null;

  async function handleCopyUpiLink() {
    if (!upiUri) return;
    await navigator.clipboard.writeText(upiUri);
    setUpiCopied(true);
    setTimeout(() => setUpiCopied(false), 2000);
  }

  const whatsAppMessage = [
    `Hi${invoiceNumber ? `, here's invoice ${invoiceNumber}` : ", here's your invoice"} for ${formatCurrency(grandTotal)}.`,
    upiUri ? `Pay via UPI: ${upiUri}` : `View invoice: ${shareUrl}`,
  ].join(" ");
  const whatsAppHref = `https://wa.me/${customerPhone ? toWhatsAppNumber(customerPhone) : ""}?text=${encodeURIComponent(whatsAppMessage)}`;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <a href={`/api/invoices/${invoiceId}/pdf`} target="_blank" rel="noreferrer" className="inline-flex">
          <Button type="button" variant="outline" size="sm">
            <Download className="h-4 w-4" /> Download PDF
          </Button>
        </a>
        <Button type="button" variant="outline" size="sm" onClick={handleSendEmail} disabled={sending || !customerEmail}>
          <Mail className="h-4 w-4" /> {sending ? "Sending..." : "Email invoice"}
        </Button>
        <a href={whatsAppHref} target="_blank" rel="noreferrer" className="inline-flex">
          <Button type="button" variant="outline" size="sm">
            <MessageCircle className="h-4 w-4" /> Send via WhatsApp
          </Button>
        </a>
        <Button type="button" variant="outline" size="sm" onClick={handleCopyShareLink}>
          {copied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
          {copied ? "Copied" : "Copy share link"}
        </Button>
        {upiUri && (
          <Button type="button" variant="outline" size="sm" onClick={() => setShowQr((v) => !v)}>
            <QrCode className="h-4 w-4" /> {showQr ? "Hide UPI QR" : "Show UPI QR"}
          </Button>
        )}
      </div>

      {!customerEmail && <p className="text-xs text-slate-400">Add a customer email to enable emailing.</p>}
      {!customerPhone && <p className="text-xs text-slate-400">Add a customer phone to prefill the WhatsApp chat.</p>}
      {!upiId && (
        <p className="text-xs text-slate-400">
          <a href="/settings/business-profile" className="underline">
            Add a UPI ID
          </a>{" "}
          to let customers pay by scanning a QR code.
        </p>
      )}
      {sendResult && <p className="text-xs text-slate-500">{sendResult}</p>}

      {showQr && upiUri && (
        <div className="flex items-start gap-4 rounded-md border border-slate-200 p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/invoices/${invoiceId}/upi-qr`} alt="UPI payment QR code" width={160} height={160} />
          <div className="space-y-2 text-sm">
            <p className="text-slate-500">Customer scans this with any UPI app (GPay/PhonePe/Paytm) to pay {formatCurrency(balanceDue)} directly.</p>
            <Button type="button" variant="outline" size="sm" onClick={handleCopyUpiLink}>
              {upiCopied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
              {upiCopied ? "Copied" : "Copy UPI link"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
