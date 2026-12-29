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
  listAppointments,
} from "@/features/appointments/appointments.api";
import { getPublicBusinesses } from "@/features/businesses/public-businesses.api";
import { getApiErrorMessage } from "@/lib/api-error";
import { formatDateTime, formatPrice } from "@/lib/format";
import { useAuth } from "@/providers/auth-provider";
import type { Appointment } from "@/types/appointment";
import type { PublicBusiness } from "@/types/business";

interface CustomerAppointmentItem {
  appointment: Appointment;
  business: PublicBusiness;
}

/**
 * Customer's Appointments Page (`/my-appointments`).
 *
 * Because the backend scopes appointments per business (`GET /businesses/:id/appointments`),
 * we load active businesses and query the user's bookings across them in parallel.
 * We also filter `appointment.customer.userId === user.id` so if the user happens
 * to be a staff/owner at one business, this page still cleanly shows only their
 * personal customer bookings.
 */
function MyAppointmentsContent() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [rescheduling, setRescheduling] =
    useState<CustomerAppointmentItem | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["my-appointments", user?.id],
    queryFn: async (): Promise<CustomerAppointmentItem[]> => {
      const directory = await getPublicBusinesses({ page: 1, limit: 50 });

      const perBusiness = await Promise.all(
        directory.data.map(async (business) => {
          const result = await listAppointments(business.id, { limit: 50 });
          return result.data
            .filter((appt) => appt.customer.userId === user?.id)
            .map((appointment) => ({ appointment, business }));
        })
      );

      // Flatten and sort soonest-first
      return perBusiness
        .flat()
        .sort((a, b) =>
          a.appointment.startTime.localeCompare(b.appointment.startTime)
        );
    },
    enabled: Boolean(user?.id),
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

  const items = data ?? [];
  const now = Date.now();

  // An appointment can be modified by a customer only while it is PENDING or
  // CONFIRMED and hasn't started yet (mirrors backend rule in `appointments.service.ts`).
  const isActionable = (appt: Appointment) =>
    (appt.status === "PENDING" || appt.status === "CONFIRMED") &&
    new Date(appt.startTime).getTime() > now;

  const upcoming = items.filter(
    ({ appointment }) =>
      appointment.status !== "CANCELLED" &&
      new Date(appointment.endTime).getTime() >= now
  );
  const pastOrCancelled = items.filter((item) => !upcoming.includes(item));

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

      {!isLoading && !isError && items.length === 0 && (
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

      {!isLoading && !isError && items.length > 0 && (
        <>
          {/* Upcoming Section */}
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">
              Upcoming ({upcoming.length})
            </h2>

            {upcoming.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                You have no upcoming appointments.
              </p>
            ) : (
              upcoming.map(({ appointment, business }) => (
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
                          href={`/b/${business.slug}`}
                          className="font-medium text-foreground underline-offset-4 hover:underline"
                        >
                          {business.name}
                        </Link>
                      </p>

                      <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatDateTime(
                            appointment.startTime,
                            business.timezone
                          )}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {appointment.durationMinutes} min &middot;{" "}
                          {formatPrice(appointment.price, business.currency)}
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
                          onClick={() =>
                            setRescheduling({ appointment, business })
                          }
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
                                businessId: business.id,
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

              {pastOrCancelled.map(({ appointment, business }) => (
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
                        {business.name} &middot;{" "}
                        {formatDateTime(
                          appointment.startTime,
                          business.timezone
                        )}{" "}
                        &middot;{" "}
                        {formatPrice(appointment.price, business.currency)}
                      </p>
                    </div>

                    <Link
                      href={`/b/${business.slug}/book?serviceId=${appointment.serviceId}`}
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
        </>
      )}

      {/* Controlled Reschedule Modal */}
      {rescheduling && (
        <RescheduleDialog
          appointment={rescheduling.appointment}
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
