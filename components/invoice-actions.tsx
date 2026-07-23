"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Mail, Link2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export function InvoiceActions({
  invoiceId,
  customerEmail,
  shareUrl,
  hasPaymentLink,
}: {
  invoiceId: string;
  customerEmail: string | null;
  shareUrl: string;
  hasPaymentLink: boolean;
}) {
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<string | null>(null);
  const [creatingLink, setCreatingLink] = useState(false);
  const [copied, setCopied] = useState(false);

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

  async function handleCreatePaymentLink() {
    setCreatingLink(true);
    try {
      const res = await fetch(`/api/invoices/${invoiceId}/payment-link`, { method: "POST" });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Failed to create payment link");
      router.refresh();
    } catch (e) {
      setSendResult(e instanceof Error ? e.message : "Failed to create payment link");
    } finally {
      setCreatingLink(false);
    }
  }

  async function handleCopyShareLink() {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a href={`/api/invoices/${invoiceId}/pdf`} target="_blank" rel="noreferrer" className="inline-flex">
        <Button type="button" variant="outline" size="sm">
          <Download className="h-4 w-4" /> Download PDF
        </Button>
      </a>
      <Button type="button" variant="outline" size="sm" onClick={handleSendEmail} disabled={sending || !customerEmail}>
        <Mail className="h-4 w-4" /> {sending ? "Sending..." : "Email invoice"}
      </Button>
      <Button type="button" variant="outline" size="sm" onClick={handleCopyShareLink}>
        {copied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
        {copied ? "Copied" : "Copy share link"}
      </Button>
      {!hasPaymentLink && (
        <Button type="button" variant="outline" size="sm" onClick={handleCreatePaymentLink} disabled={creatingLink}>
          {creatingLink ? "Creating..." : "Create Razorpay link"}
        </Button>
      )}
      {!customerEmail && <p className="text-xs text-slate-400">Add a customer email to enable emailing.</p>}
      {sendResult && <p className="text-xs text-slate-500">{sendResult}</p>}
    </div>
  );
}
