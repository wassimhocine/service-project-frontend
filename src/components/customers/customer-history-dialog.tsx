"use client";

import { useQuery } from "@tanstack/react-query";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { listAppointments } from "@/features/appointments/appointments.api";
import { getApiErrorMessage } from "@/lib/api-error";
import { formatDateTime, formatPrice } from "@/lib/format";
import type { Customer } from "@/types/customer";

interface CustomerHistoryDialogProps {
  businessId: string;
  timezone: string;
  currency: string;
  customer: Customer | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Displays a customer's internal notes and appointment history at this business.
 */
export function CustomerHistoryDialog({
  businessId,
  timezone,
  currency,
  customer,
  open,
  onOpenChange,
}: CustomerHistoryDialogProps) {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["customer-appointments", businessId, customer?.id],
    queryFn: () =>
      listAppointments(businessId, {
        customerId: customer!.id,
        limit: 50,
      }),
    enabled: open && Boolean(customer?.id),
  });

  const appointments = data?.data ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {customer
              ? `${customer.firstName} ${customer.lastName}`
              : "Customer History"}
          </DialogTitle>
          {customer && (
            <DialogDescription>
              {customer.email} &middot; {customer.phone}
            </DialogDescription>
          )}
        </DialogHeader>

        {customer?.notes && (
          <div className="rounded-lg bg-muted/50 p-3 text-sm">
            <p className="text-xs font-medium text-muted-foreground">
              Internal Notes
            </p>
            <p className="mt-1 whitespace-pre-wrap">{customer.notes}</p>
          </div>
        )}

        <div className="space-y-2 pt-2">
          <p className="text-sm font-medium">
            Appointments ({data?.pagination.total ?? 0})
          </p>

          {isLoading && (
            <div className="space-y-2">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          )}

          {isError && (
            <p className="text-sm text-destructive">
              {getApiErrorMessage(error, "Could not load appointment history.")}
            </p>
          )}

          {!isLoading && !isError && appointments.length === 0 && (
            <p className="rounded-lg border border-dashed py-6 text-center text-sm text-muted-foreground">
              No appointments recorded for this customer yet.
            </p>
          )}

          {!isLoading && !isError && appointments.length > 0 && (
            <div className="divide-y rounded-lg border">
              {appointments.map((appt) => (
                <div
                  key={appt.id}
                  className="flex flex-col gap-1 p-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{appt.service.name}</span>
                      <StatusBadge status={appt.status} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatDateTime(appt.startTime, timezone)} &middot; with{" "}
                      {appt.staff.user.firstName} {appt.staff.user.lastName}
                    </p>
                  </div>
                  <span className="text-xs font-medium">
                    {formatPrice(appt.price, currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
