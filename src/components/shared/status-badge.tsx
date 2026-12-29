import { Badge } from "@/components/ui/badge";
import type { AppointmentStatus } from "@/types/appointment";

const STATUS_LABELS: Record<AppointmentStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  NO_SHOW: "No-show",
};

const STATUS_CLASSES: Record<AppointmentStatus, string> = {
  PENDING: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  CONFIRMED: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  COMPLETED: "bg-blue-500/15 text-blue-700 dark:text-blue-400",
  CANCELLED: "bg-muted text-muted-foreground",
  NO_SHOW: "bg-destructive/15 text-destructive",
};

/**
 * Reusable color-coded badge for appointment lifecycle statuses.
 * Reused across both `/my-appointments` and the business dashboard.
 */
export function StatusBadge({ status }: { status: AppointmentStatus }) {
  return (
    <Badge variant="secondary" className={STATUS_CLASSES[status]}>
      {STATUS_LABELS[status]}
    </Badge>
  );
}
