import type { ReactNode } from "react";
import { FileCheck2, IndianRupee, Sparkles } from "lucide-react";
import { Logo } from "@/components/logo";

const HIGHLIGHTS = [
  { icon: FileCheck2, text: "GST-compliant invoices in under 60 seconds" },
  { icon: IndianRupee, text: "Automatic CGST / SGST / IGST calculation" },
  { icon: Sparkles, text: "GSTR-1 ready export for your CA" },
];

export function AuthShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-ink p-12 lg:flex">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />
        <div className="absolute -bottom-32 left-10 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />
        <div className="relative">
          <Logo inverted className="text-5xl" />
        </div>
        <div className="relative space-y-8">
          <h1 className="text-3xl font-semibold leading-tight text-white text-balance">
            Professional, tax-compliant invoices without the accounting bloat.
          </h1>
          <ul className="space-y-4">
            {HIGHLIGHTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-white/80">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/15">
                  <Icon className="h-4 w-4 text-accent-soft" />
                </span>
                <span className="text-sm">{text}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-white/50">
          Built for freelancers, consultants &amp; small businesses in India.
        </p>
      </div>

      <div className="flex w-full flex-col items-center justify-center px-4 py-12 lg:w-1/2">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex justify-center lg:hidden">
            <Logo className="text-3xl" />
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-lg shadow-slate-200/50">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold text-slate-900">{title}</h2>
              <p className="mt-1 text-sm text-slate-500">{description}</p>
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
