"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, Clock } from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/auth-guard";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  createAppointment,
  getAvailability,
} from "@/features/appointments/appointments.api";
import { getPublicBusinessBySlug } from "@/features/businesses/public-businesses.api";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  formatDateTime,
  formatPrice,
  formatSlotTime,
  getTodayDateKey,
} from "@/lib/format";

/**
 * 4-Step Customer Booking Flow (`/b/[slug]/book`).
 *
 * Kept in one straightforward component so the data flow between steps is easy
 * to trace:
 *   Step 1: Choose a service (`serviceId`)
 *   Step 2: Choose a staff member who offers that service, or "Any available" (`staffId`)
 *   Step 3: Choose a date (`date`) -> fetches live free slots -> pick a `startTime`
 *   Step 4: Add optional `notes` and confirm (`POST /businesses/:id/appointments`)
 */
function BookingFlow() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  // Wizard selections
  const [serviceId, setServiceId] = useState("");
  const [staffId, setStaffId] = useState(""); // "" means "Any available staff"
  const [date, setDate] = useState("");
  const [selectedStartTime, setSelectedStartTime] = useState("");
  const [notes, setNotes] = useState("");

  // Load business info, services, and staff by slug
  const {
    data: business,
    isLoading: isBusinessLoading,
    isError: isBusinessError,
    error: businessError,
  } = useQuery({
    queryKey: ["public-business", slug],
    queryFn: () => getPublicBusinessBySlug(slug),
    enabled: Boolean(slug),
  });

  // Pre-fill `serviceId` (from `?serviceId=...`) and default `date` to today
  // once the business loads.
  useEffect(() => {
    if (!business) return;

    if (!date) {
      setDate(getTodayDateKey(business.timezone));
    }

    if (!serviceId) {
      const fromUrl = new URLSearchParams(window.location.search).get(
        "serviceId"
      );
      const exists = business.services.some((s) => s.id === fromUrl);
      if (fromUrl && exists) {
        setServiceId(fromUrl);
      } else if (business.services.length > 0) {
        setServiceId(business.services[0].id);
      }
    }
  }, [business, date, serviceId]);

  // Dependent query: only runs when we have `business.id`, `serviceId`, and `date`.
  // Automatically refetches whenever the customer changes service, staff, or date!
  const {
    data: availability,
    isLoading: isSlotsLoading,
    isError: isSlotsError,
    error: slotsError,
  } = useQuery({
    queryKey: ["availability", business?.id, serviceId, staffId, date],
    queryFn: () =>
      getAvailability(business!.id, {
        date,
        serviceId,
        staffId: staffId || undefined,
      }),
    enabled: Boolean(business?.id && serviceId && date),
  });

  // Mutation to submit the booking
  const bookMutation = useMutation({
    mutationFn: () =>
      createAppointment(business!.id, {
        serviceId,
        staffId: staffId || undefined,
        startTime: selectedStartTime,
        notes: notes.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success("Appointment booked!");
      // Invalidate availability & appointments caches so lists reflect the new booking
      queryClient.invalidateQueries({ queryKey: ["availability"] });
      queryClient.invalidateQueries({ queryKey: ["my-appointments"] });
      router.push("/my-appointments");
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Could not complete booking"));
      // Refresh slots in case someone else just grabbed that slot (409 Conflict)
      queryClient.invalidateQueries({
        queryKey: ["availability", business?.id, serviceId, staffId, date],
      });
    },
  });

  if (isBusinessLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-8">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (isBusinessError || !business) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold">Business not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {getApiErrorMessage(businessError)}
        </p>
        <Link
          href="/"
          className={buttonVariants({ variant: "outline", className: "mt-6" })}
        >
          Back to directory
        </Link>
      </div>
    );
  }

  const selectedService = business.services.find((s) => s.id === serviceId);
  // Only show staff members assigned to perform the selected service
  const eligibleStaff = business.staff.filter((member) =>
    member.serviceIds.includes(serviceId)
  );
  const selectedStaff = eligibleStaff.find((m) => m.id === staffId);
  const today = getTodayDateKey(business.timezone);
  const slots = availability?.slots ?? [];

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <div>
        <Link
          href={`/b/${business.slug}`}
          className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {business.name}
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">
          Book an Appointment
        </h1>
        <p className="text-sm text-muted-foreground">
          {business.name} &middot; All times shown in {business.timezone}
        </p>
      </div>

      {business.services.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            This business has no active services available for booking yet.
          </CardContent>
        </Card>
      ) : (
        <>
          {/* STEP 1: Select Service */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">1. Select a Service</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {business.services.map((service) => {
                const isSelected = service.id === serviceId;
                return (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => {
                      setServiceId(service.id);
                      // Reset staff & time slot when switching services
                      setStaffId("");
                      setSelectedStartTime("");
                    }}
                    className={`flex flex-col items-start rounded-lg border p-3 text-left transition ${
                      isSelected
                        ? "border-primary bg-primary/5 ring-1 ring-primary"
                        : "hover:bg-muted/50"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between font-medium">
                      <span>{service.name}</span>
                      {isSelected && <Check className="h-4 w-4 text-primary" />}
                    </div>
                    <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {service.durationMinutes} min
                      </span>
                      <span className="font-medium text-foreground">
                        {formatPrice(service.price, business.currency)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </CardContent>
          </Card>

          {/* STEP 2: Select Staff */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                2. Choose a Staff Member
              </CardTitle>
              <CardDescription>
                Pick a specific team member or let us assign anyone available.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant={staffId === "" ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  setStaffId("");
                  setSelectedStartTime("");
                }}
              >
                Any available staff
              </Button>

              {eligibleStaff.map((member) => (
                <Button
                  key={member.id}
                  type="button"
                  variant={staffId === member.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    setStaffId(member.id);
                    setSelectedStartTime("");
                  }}
                >
                  {member.firstName} {member.lastName}
                </Button>
              ))}
            </CardContent>
          </Card>

          {/* STEP 3: Select Date & Time Slot */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                3. Pick a Date &amp; Time
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="max-w-xs space-y-2">
                <Label htmlFor="booking-date">Date</Label>
                <Input
                  id="booking-date"
                  type="date"
                  min={today}
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setSelectedStartTime("");
                  }}
                />
              </div>

              <div>
                <Label className="mb-2 block">Available Times</Label>

                {isSlotsLoading && (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <Skeleton key={i} className="h-9 w-full" />
                    ))}
                  </div>
                )}

                {isSlotsError && (
                  <p className="text-sm text-destructive">
                    {getApiErrorMessage(
                      slotsError,
                      "Could not load available slots."
                    )}
                  </p>
                )}

                {!isSlotsLoading && !isSlotsError && slots.length === 0 && (
                  <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                    No available slots on this date. Try picking another day.
                  </p>
                )}

                {!isSlotsLoading && !isSlotsError && slots.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                    {slots.map((slot) => {
                      const isChosen = slot.startTime === selectedStartTime;
                      return (
                        <Button
                          key={slot.startTime}
                          type="button"
                          size="sm"
                          variant={isChosen ? "default" : "outline"}
                          onClick={() => setSelectedStartTime(slot.startTime)}
                        >
                          {formatSlotTime(slot.startTime, business.timezone)}
                        </Button>
                      );
                    })}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* STEP 4: Review & Confirm */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                4. Confirm Your Booking
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {selectedService && (
                <div className="rounded-lg bg-muted/50 p-4 text-sm space-y-1">
                  <p>
                    <span className="text-muted-foreground">Service:</span>{" "}
                    <span className="font-medium">{selectedService.name}</span>{" "}
                    ({selectedService.durationMinutes} min &middot;{" "}
                    {formatPrice(selectedService.price, business.currency)})
                  </p>
                  <p>
                    <span className="text-muted-foreground">Staff:</span>{" "}
                    <span className="font-medium">
                      {selectedStaff
                        ? `${selectedStaff.firstName} ${selectedStaff.lastName}`
                        : "Any available staff"}
                    </span>
                  </p>
                  <p>
                    <span className="text-muted-foreground">When:</span>{" "}
                    <span className="font-medium">
                      {selectedStartTime
                        ? formatDateTime(selectedStartTime, business.timezone)
                        : "Select a time slot above"}
                    </span>
                  </p>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="notes">Notes (optional)</Label>
                <Textarea
                  id="notes"
                  rows={3}
                  placeholder="Anything the staff should know beforehand?"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <Button
                type="button"
                className="w-full"
                disabled={!selectedStartTime || bookMutation.isPending}
                onClick={() => bookMutation.mutate()}
              >
                {bookMutation.isPending
                  ? "Confirming booking..."
                  : "Confirm Booking"}
              </Button>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

/**
 * `/b/[slug]/book` requires an authenticated customer account.
 */
export default function BookAppointmentPage() {
  return (
    <AuthGuard>
      <BookingFlow />
    </AuthGuard>
  );
}
