import { Badge, type BadgeProps } from "@/components/ui/badge"

type Variant = NonNullable<BadgeProps["variant"]>

const STATUS_META: Record<string, { label: string; variant: Variant }> = {
  // Quotations
  draft: { label: "Draft", variant: "neutral" },
  sent: { label: "Sent", variant: "info" },
  negotiation: { label: "Negotiation", variant: "warning" },
  won: { label: "Won", variant: "success" },
  lost: { label: "Lost", variant: "danger" },
  expired: { label: "Expired", variant: "neutral" },

  // Material status
  order_placed: { label: "Order Placed", variant: "info" },
  under_process: { label: "Under Process", variant: "warning" },
  material_ready: { label: "Material Ready", variant: "accent" },
  dispatched: { label: "Dispatched", variant: "success" },

  // Purchase order status
  acknowledged: { label: "Acknowledged", variant: "info" },
  partially_received: { label: "Partially Received", variant: "warning" },
  received: { label: "Received", variant: "success" },
  closed: { label: "Closed", variant: "neutral" },
  cancelled: { label: "Cancelled", variant: "danger" },

  // Invoice status
  unpaid: { label: "Unpaid", variant: "info" },
  partially_paid: { label: "Partially Paid", variant: "warning" },
  paid: { label: "Paid", variant: "success" },
  overdue: { label: "Overdue", variant: "danger" },

  // Attendance
  present: { label: "Present", variant: "success" },
  absent: { label: "Absent", variant: "danger" },
  half_day: { label: "Half Day", variant: "warning" },
  leave: { label: "Leave", variant: "neutral" },
  wfh: { label: "WFH", variant: "info" },

  // Generic
  active: { label: "Active", variant: "success" },
  inactive: { label: "Inactive", variant: "neutral" },

  // Ageing buckets
  "ageing_0-30": { label: "0-30 days", variant: "success" },
  "ageing_31-60": { label: "31-60 days", variant: "info" },
  "ageing_61-90": { label: "61-90 days", variant: "warning" },
  "ageing_90+": { label: "90+ days", variant: "danger" },
}

function fallbackLabel(status: string): string {
  return status
    .split("_")
    .map((w) => w[0]?.toUpperCase() + w.slice(1))
    .join(" ")
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const meta = STATUS_META[status] ?? { label: fallbackLabel(status), variant: "neutral" as Variant }
  return (
    <Badge variant={meta.variant} className={className}>
      {meta.label}
    </Badge>
  )
}
