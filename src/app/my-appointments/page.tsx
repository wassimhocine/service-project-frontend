"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Calendar, Clock, User as UserIcon } from "lucide-react";
import { toast } from "sonner";
import { RescheduleDialog } from "@/components/appointments/reschedule-dialog";
import { AuthGuard } from "@/components/auth/auth-guard";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  cancelAppointment,
  listMyAppointments,
} from "@/features/appointments/appointments.api";
import { getApiErrorMessage } from "@/lib/api-error";
import { formatDateTime, formatPrice } from "@/lib/format";
import type { MyAppointment } from "@/types/appointment";

const PAGE_LIMIT = 20;

/**
 * Customer's Appointments Page (`/my-appointments`).
 *
 * Fetches all of the signed-in user's bookings across all businesses in ONE
 * paginated request (`GET /api/v1/auth/me/appointments`). Each appointment
 * already includes its `business` info (name, slug, timezone, currency).
 */
function MyAppointmentsContent() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [rescheduling, setRescheduling] = useState<MyAppointment | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["my-appointments", page],
    queryFn: () => listMyAppointments({ page, limit: PAGE_LIMIT }),
  });

  const cancelMutation = useMutation({
    mutationFn: ({
      businessId,
      appointmentId,
    }: {
      businessId: string;
      appointmentId: string;
    }) => cancelAppointment(businessId, appointmentId),
    onSuccess: () => {
      toast.success("Appointment cancelled");
      queryClient.invalidateQueries({ queryKey: ["my-appointments"] });
      queryClient.invalidateQueries({ queryKey: ["availability"] });
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Could not cancel appointment"));
    },
  });

  const appointments = data?.data ?? [];
  const pagination = data?.pagination;
  const now = Date.now();

  // Customers can only cancel/reschedule PENDING or CONFIRMED future bookings
  const isActionable = (appt: MyAppointment) =>
    (appt.status === "PENDING" || appt.status === "CONFIRMED") &&
    new Date(appt.startTime).getTime() > now;

  const upcoming = appointments.filter(
    (appt) =>
      appt.status !== "CANCELLED" && new Date(appt.endTime).getTime() >= now
  );
  const pastOrCancelled = appointments.filter(
    (appt) => !upcoming.includes(appt)
  );

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Appointments</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            View, reschedule, or cancel your upcoming bookings.
          </p>
        </div>
        <Link href="/" className={buttonVariants({ variant: "outline" })}>
          Browse businesses
        </Link>
      </div>

      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      )}

      {isError && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-center text-sm text-destructive">
          {getApiErrorMessage(error, "Failed to load your appointments.")}
        </div>
      )}

      {!isLoading && !isError && appointments.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="font-medium">No appointments yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Explore local businesses to book your first appointment.
            </p>
            <Link href="/" className={buttonVariants({ className: "mt-4" })}>
              Explore businesses
            </Link>
          </CardContent>
        </Card>
      )}

      {!isLoading && !isError && appointments.length > 0 && (
        <>
          {/* Upcoming Section */}
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">
              Upcoming ({upcoming.length})
            </h2>

            {upcoming.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                You have no upcoming appointments on this page.
              </p>
            ) : (
              upcoming.map((appointment) => (
                <Card key={appointment.id}>
                  <CardContent className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">
                          {appointment.service.name}
                        </span>
                        <StatusBadge status={appointment.status} />
                      </div>

                      <p className="text-sm text-muted-foreground">
                        at{" "}
                        <Link
                          href={`/b/${appointment.business.slug}`}
                          className="font-medium text-foreground underline-offset-4 hover:underline"
                        >
                          {appointment.business.name}
                        </Link>
                      </p>

                      <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatDateTime(
                            appointment.startTime,
                            appointment.business.timezone
                          )}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {appointment.durationMinutes} min &middot;{" "}
                          {formatPrice(
                            appointment.price,
                            appointment.business.currency
                          )}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <UserIcon className="h-3.5 w-3.5" />
                          {appointment.staff.user.firstName}{" "}
                          {appointment.staff.user.lastName}
                        </span>
                      </div>
                    </div>

                    {isActionable(appointment) && (
                      <div className="flex shrink-0 gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setRescheduling(appointment)}
                        >
                          Reschedule
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          disabled={cancelMutation.isPending}
                          onClick={() => {
                            if (
                              window.confirm(
                                "Are you sure you want to cancel this appointment?"
                              )
                            ) {
                              cancelMutation.mutate({
                                businessId: appointment.businessId,
                                appointmentId: appointment.id,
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
              ))
            )}
          </section>

          {/* Past & Cancelled Section */}
          {pastOrCancelled.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold">
                Past &amp; Cancelled ({pastOrCancelled.length})
              </h2>

              {pastOrCancelled.map((appointment) => (
                <Card key={appointment.id} className="opacity-80">
                  <CardContent className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">
                          {appointment.service.name}
                        </span>
                        <StatusBadge status={appointment.status} />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {appointment.business.name} &middot;{" "}
                        {formatDateTime(
                          appointment.startTime,
                          appointment.business.timezone
                        )}{" "}
                        &middot;{" "}
                        {formatPrice(
                          appointment.price,
                          appointment.business.currency
                        )}
                      </p>
                    </div>

                    <Link
                      href={`/b/${appointment.business.slug}/book?serviceId=${appointment.serviceId}`}
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                      })}
                    >
                      Book again
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </section>
          )}

          {/* Pagination */}
          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t pt-6">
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

      {/* Controlled Reschedule Modal */}
      {rescheduling && (
        <RescheduleDialog
          appointment={rescheduling}
          timezone={rescheduling.business.timezone}
          open={Boolean(rescheduling)}
          onOpenChange={(open) => {
            if (!open) setRescheduling(null);
          }}
        />
      )}
    </div>
  );
}

export default function MyAppointmentsPage() {
  return (
    <AuthGuard>
      <MyAppointmentsContent />
    </AuthGuard>
  );
}
