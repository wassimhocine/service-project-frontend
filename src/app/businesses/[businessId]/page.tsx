"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Calendar, Clock, ExternalLink, Settings } from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { listAppointments } from "@/features/appointments/appointments.api";
import { formatDateTime, formatPrice } from "@/lib/format";
import { useBusiness } from "@/providers/business-provider";

/**
 * Business Dashboard Overview (`/businesses/[businessId]`).
 *
 * Shows a quick summary of the active business and its next upcoming
 * appointments (automatically scoped by role on the backend: owners/managers
 * see all business bookings; staff see their own assigned bookings).
 */
export default function BusinessOverviewPage() {
  const business = useBusiness();

  // Fetch upcoming appointments starting from the start of today (UTC)
  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);

  const { data: appointmentsData, isLoading } = useQuery({
    queryKey: ["business-overview-appointments", business.id],
    queryFn: () =>
      listAppointments(business.id, {
        from: startOfToday.toISOString(),
        limit: 10,
      }),
  });

  const upcoming = appointmentsData?.data ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">
              {business.name}
            </h1>
            <Badge
              variant={
                business.status === "ACTIVE" ? "secondary" : "destructive"
              }
            >
              {business.status}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {business.description || "Manage your business operations below."}
          </p>
        </div>

        <div className="flex gap-2">
          <Link
            href={`/b/${business.slug}`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <ExternalLink className="mr-1.5 h-4 w-4" />
            Storefront
          </Link>
          {business.myRole === "OWNER" && (
            <Link
              href={`/businesses/${business.id}/settings`}
              className={buttonVariants({ size: "sm" })}
            >
              <Settings className="mr-1.5 h-4 w-4" />
              Settings
            </Link>
          )}
        </div>
      </div>

      {/* Quick Info Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Upcoming Appointments</CardDescription>
            <CardTitle className="text-2xl">
              {isLoading ? "…" : (appointmentsData?.pagination.total ?? 0)}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Timezone &amp; Currency</CardDescription>
            <CardTitle className="text-lg">
              {business.timezone} &middot; {business.currency}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Public Booking Link</CardDescription>
            <CardTitle className="truncate text-base font-medium">
              /b/{business.slug}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Upcoming Appointments List */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Upcoming Appointments</CardTitle>
          <CardDescription>
            {business.myRole === "STAFF"
              ? "Appointments assigned to you from today onward."
              : "Next scheduled bookings across your business."}
          </CardDescription>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : upcoming.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No upcoming appointments scheduled yet.
            </p>
          ) : (
            <div className="divide-y">
              {upcoming.map((appt) => (
                <div
                  key={appt.id}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{appt.service.name}</span>
                      <StatusBadge status={appt.status} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Customer: {appt.customer.firstName}{" "}
                      {appt.customer.lastName} &middot; Staff:{" "}
                      {appt.staff.user.firstName} {appt.staff.user.lastName}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDateTime(appt.startTime, business.timezone)}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-foreground">
                      <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                      {formatPrice(appt.price, business.currency)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
