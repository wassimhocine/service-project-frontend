"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Calendar, Clock, Plus, User as UserIcon } from "lucide-react";
import { toast } from "sonner";
import { CreateAppointmentDialog } from "@/components/appointments/create-appointment-dialog";
import { RescheduleDialog } from "@/components/appointments/reschedule-dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  cancelAppointment,
  completeAppointment,
  listAppointments,
  markNoShowAppointment,
  updateAppointment,
} from "@/features/appointments/appointments.api";
import { listStaff } from "@/features/staff/staff.api";
import { getApiErrorMessage } from "@/lib/api-error";
import { formatDateTime, formatPrice } from "@/lib/format";
import { useBusiness } from "@/providers/business-provider";
import type { Appointment, AppointmentStatus } from "@/types/appointment";

const PAGE_LIMIT = 20;

type LifecycleAction = "confirm" | "complete" | "no-show" | "cancel";

/**
 * Business Appointments Dashboard (`/businesses/[businessId]/appointments`).
 *
 * - Accessible to `OWNER`, `MANAGER`, and `STAFF` (the backend automatically
 *   limits `STAFF` to appointments assigned to them).
 * - Mirrors the backend appointment state machine:
 *   - PENDING   -> Confirm, Reschedule, Cancel
 *   - CONFIRMED -> Complete, No-show, Reschedule, Cancel
 *   - COMPLETED / CANCELLED / NO_SHOW -> Terminal (read-only)
 */
export default function BusinessAppointmentsPage() {
  const business = useBusiness();
  const queryClient = useQueryClient();
  const isManager = business.myRole !== "STAFF";

  // Filter state
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | "ALL">(
    "ALL"
  );
  const [staffFilter, setStaffFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);

  // Modals
  const [createOpen, setCreateOpen] = useState(false);
  const [rescheduling, setRescheduling] = useState<Appointment | null>(null);

  // Load staff list for the staff filter dropdown (OWNER / MANAGER only)
  const staffQuery = useQuery({
    queryKey: ["staff", business.id],
    queryFn: () => listStaff(business.id, { limit: 100 }),
    enabled: isManager,
  });

  // Convert plain YYYY-MM-DD inputs into ISO date-time bounds for the backend
  const fromIso = fromDate ? `${fromDate}T00:00:00.000Z` : undefined;
  const toIso = toDate ? `${toDate}T23:59:59.999Z` : undefined;

  const { data, isLoading, isError, error } = useQuery({
    queryKey: [
      "business-appointments",
      business.id,
      statusFilter,
      staffFilter,
      fromDate,
      toDate,
      page,
    ],
    queryFn: () =>
      listAppointments(business.id, {
        status: statusFilter === "ALL" ? undefined : statusFilter,
        staffId: isManager && staffFilter ? staffFilter : undefined,
        from: fromIso,
        to: toIso,
        page,
        limit: PAGE_LIMIT,
      }),
  });

  // Single mutation handling all 4 lifecycle state transitions cleanly
  const actionMutation = useMutation({
    mutationFn: ({
      appointmentId,
      action,
    }: {
      appointmentId: string;
      action: LifecycleAction;
    }) => {
      switch (action) {
        case "confirm":
          return updateAppointment(business.id, appointmentId, {
            status: "CONFIRMED",
          });
        case "complete":
          return completeAppointment(business.id, appointmentId);
        case "no-show":
          return markNoShowAppointment(business.id, appointmentId);
        case "cancel":
          return cancelAppointment(business.id, appointmentId);
      }
    },
    onSuccess: (_data, variables) => {
      const labels: Record<LifecycleAction, string> = {
        confirm: "Appointment confirmed",
        complete: "Appointment marked completed",
        "no-show": "Appointment marked as no-show",
        cancel: "Appointment cancelled",
      };
      toast.success(labels[variables.action]);
      queryClient.invalidateQueries({ queryKey: ["business-appointments"] });
      queryClient.invalidateQueries({
        queryKey: ["business-overview-appointments"],
      });
      queryClient.invalidateQueries({ queryKey: ["availability"] });
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Could not update appointment"));
    },
  });

  function clearFilters() {
    setStatusFilter("ALL");
    setStaffFilter("");
    setFromDate("");
    setToDate("");
    setPage(1);
  }

  const hasFilters =
    statusFilter !== "ALL" || Boolean(staffFilter || fromDate || toDate);
  const appointments = data?.data ?? [];
  const pagination = data?.pagination;
  const staffList = staffQuery.data?.data ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Appointments</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isManager
              ? `View and manage all appointments for ${business.name}.`
              : "View and manage appointments assigned to you."}
          </p>
        </div>

        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="mr-1.5 h-4 w-4" />
          New Appointment
        </Button>
      </div>

      {/* Filters Card */}
      <Card>
        <CardContent className="grid grid-cols-1 gap-3 py-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1">
            <Label htmlFor="filter-status" className="text-xs">
              Status
            </Label>
            <select
              id="filter-status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as AppointmentStatus | "ALL");
                setPage(1);
              }}
              className="flex h-9 w-full rounded-md border bg-background px-2.5 text-sm"
            >
              <option value="ALL">All statuses</option>
              <option value="PENDING">Pending</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="NO_SHOW">No-show</option>
            </select>
          </div>

          {isManager && (
            <div className="space-y-1">
              <Label htmlFor="filter-staff" className="text-xs">
                Staff member
              </Label>
              <select
                id="filter-staff"
                value={staffFilter}
                onChange={(e) => {
                  setStaffFilter(e.target.value);
                  setPage(1);
                }}
                className="flex h-9 w-full rounded-md border bg-background px-2.5 text-sm"
              >
                <option value="">All staff</option>
                {staffList.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.user.firstName} {m.user.lastName}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-1">
            <Label htmlFor="filter-from" className="text-xs">
              From date
            </Label>
            <Input
              id="filter-from"
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="filter-to" className="text-xs">
              To date
            </Label>
            <Input
              id="filter-to"
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
            />
          </div>

          {hasFilters && (
            <div className="sm:col-span-2 lg:col-span-4">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearFilters}
              >
                Clear filters
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* States */}
      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      )}

      {isError && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-center text-sm text-destructive">
          {getApiErrorMessage(error, "Failed to load appointments.")}
        </div>
      )}

      {!isLoading && !isError && appointments.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="font-medium">No appointments found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {hasFilters
                ? "Try clearing or adjusting your filters."
                : "Create an appointment manually or share your public booking link."}
            </p>
          </CardContent>
        </Card>
      )}

      {!isLoading && !isError && appointments.length > 0 && (
        <>
          <div className="space-y-3">
            {appointments.map((appt) => (
              <Card key={appt.id}>
                <CardContent className="flex flex-col gap-4 py-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{appt.service.name}</span>
                      <StatusBadge status={appt.status} />
                    </div>

                    <p className="text-sm text-muted-foreground">
                      Customer:{" "}
                      <span className="font-medium text-foreground">
                        {appt.customer.firstName} {appt.customer.lastName}
                      </span>
                      {appt.customer.phone ? ` · ${appt.customer.phone}` : ""}
                    </p>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 pt-0.5 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDateTime(appt.startTime, business.timezone)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {appt.durationMinutes} min &middot;{" "}
                        {formatPrice(appt.price, business.currency)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <UserIcon className="h-3.5 w-3.5" />
                        {appt.staff.user.firstName} {appt.staff.user.lastName}
                      </span>
                    </div>

                    {appt.notes && (
                      <p className="pt-1 text-xs text-muted-foreground">
                        Note: {appt.notes}
                      </p>
                    )}
                  </div>

                  {/* State-machine action buttons */}
                  {(appt.status === "PENDING" ||
                    appt.status === "CONFIRMED") && (
                    <div className="flex flex-wrap shrink-0 gap-2">
                      {appt.status === "PENDING" && (
                        <Button
                          size="sm"
                          disabled={actionMutation.isPending}
                          onClick={() =>
                            actionMutation.mutate({
                              appointmentId: appt.id,
                              action: "confirm",
                            })
                          }
                        >
                          Confirm
                        </Button>
                      )}

                      {appt.status === "CONFIRMED" && (
                        <>
                          <Button
                            size="sm"
                            disabled={actionMutation.isPending}
                            onClick={() =>
                              actionMutation.mutate({
                                appointmentId: appt.id,
                                action: "complete",
                              })
                            }
                          >
                            Complete
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={actionMutation.isPending}
                            onClick={() =>
                              actionMutation.mutate({
                                appointmentId: appt.id,
                                action: "no-show",
                              })
                            }
                          >
                            No-show
                          </Button>
                        </>
                      )}

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setRescheduling(appt)}
                      >
                        Reschedule
                      </Button>

                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={actionMutation.isPending}
                        onClick={() => {
                          if (
                            window.confirm(
                              "Are you sure you want to cancel this appointment?"
                            )
                          ) {
                            actionMutation.mutate({
                              appointmentId: appt.id,
                              action: "cancel",
                            });
                          }
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t pt-4">
              <p className="text-sm text-muted-foreground">
                Page {pagination.page} of {pagination.totalPages} (
                {pagination.total} total)
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modals */}
      <CreateAppointmentDialog
        businessId={business.id}
        timezone={business.timezone}
        currency={business.currency}
        callerRole={business.myRole}
        open={createOpen}
        onOpenChange={setCreateOpen}
      />

      {rescheduling && (
        <RescheduleDialog
          appointment={rescheduling}
          timezone={business.timezone}
          open={Boolean(rescheduling)}
          onOpenChange={(open) => {
            if (!open) setRescheduling(null);
          }}
        />
      )}
    </div>
  );
}
