import { Badge } from "@/components/ui/badge";
import type { InvoiceStatus } from "@/types/database";

const STATUS_CONFIG: Record<InvoiceStatus, { label: string; variant: "gray" | "blue" | "yellow" | "green" | "red" }> = {
  draft: { label: "Draft", variant: "gray" },
  sent: { label: "Sent", variant: "blue" },
  partially_paid: { label: "Partially Paid", variant: "yellow" },
  paid: { label: "Paid", variant: "green" },
  overdue: { label: "Overdue", variant: "red" },
};

export function StatusBadge({ status }: { status: InvoiceStatus }) {
  const config = STATUS_CONFIG[status];
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
