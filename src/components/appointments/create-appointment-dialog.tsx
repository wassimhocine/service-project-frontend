"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  createAppointment,
  getAvailability,
} from "@/features/appointments/appointments.api";
import { listCustomers } from "@/features/customers/customers.api";
import { listServices } from "@/features/services/services.api";
import { listStaff } from "@/features/staff/staff.api";
import { getApiErrorMessage } from "@/lib/api-error";
import { formatPrice, formatSlotTime, getTodayDateKey } from "@/lib/format";
import { useAuth } from "@/providers/auth-provider";
import type { BusinessRole } from "@/types/business";

interface CreateAppointmentDialogProps {
  businessId: string;
  timezone: string;
  currency: string;
  callerRole: BusinessRole;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Modal allowing business members (OWNER, MANAGER, or STAFF) to book an
 * appointment on behalf of an existing customer record.
 *
 * Notice how role rules work cleanly with the backend:
 * - OWNER / MANAGER can pick any active staff member who offers the service
 *   (or "Any available").
 * - STAFF members can only book for themselves, so we automatically pass their
 *   own staff ID when checking availability and omit `staffId` on submit.
 */
export function CreateAppointmentDialog({
  businessId,
  timezone,
  currency,
  callerRole,
  open,
  onOpenChange,
}: CreateAppointmentDialogProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const today = getTodayDateKey(timezone);

  const [customerId, setCustomerId] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [staffId, setStaffId] = useState("");
  const [date, setDate] = useState(today);
  const [startTime, setStartTime] = useState("");
  const [notes, setNotes] = useState("");

  // Load customers, active services, and active staff when modal opens
  const customersQuery = useQuery({
    queryKey: ["customers-select", businessId],
    queryFn: () => listCustomers(businessId, { limit: 100 }),
    enabled: open,
  });

  const servicesQuery = useQuery({
    queryKey: ["services-active-select", businessId],
    queryFn: () => listServices(businessId, { status: "ACTIVE", limit: 100 }),
    enabled: open,
  });

  const staffQuery = useQuery({
    queryKey: ["staff-active-select", businessId],
    queryFn: () => listStaff(businessId, { status: "ACTIVE", limit: 100 }),
    enabled: open,
  });

  const customers = customersQuery.data?.data ?? [];
  const services = servicesQuery.data?.data ?? [];
  const allStaff = staffQuery.data?.data ?? [];

  // If caller is STAFF, find their own staff membership ID for availability lookup
  const selfStaff =
    callerRole === "STAFF"
      ? allStaff.find((m) => m.userId === user?.id)
      : undefined;

  // Filter staff to only those assigned to the chosen service
  const eligibleStaff = allStaff.filter((m) =>
    m.staffServices.some((s) => s.serviceId === serviceId)
  );

  const effectiveStaffId =
    callerRole === "STAFF" ? selfStaff?.id : staffId || undefined;

  const availabilityQuery = useQuery({
    queryKey: [
      "availability",
      businessId,
      serviceId,
      effectiveStaffId ?? "",
      date,
    ],
    queryFn: () =>
      getAvailability(businessId, {
        date,
        serviceId,
        staffId: effectiveStaffId,
      }),
    enabled:
      open &&
      Boolean(serviceId && date) &&
      (callerRole !== "STAFF" || Boolean(selfStaff?.id)),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      createAppointment(businessId, {
        customerId,
        serviceId,
        staffId: callerRole === "STAFF" ? undefined : staffId || undefined,
        startTime,
        notes: notes.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success("Appointment created");
      queryClient.invalidateQueries({ queryKey: ["business-appointments"] });
      queryClient.invalidateQueries({
        queryKey: ["business-overview-appointments"],
      });
      queryClient.invalidateQueries({ queryKey: ["availability"] });
      setStartTime("");
      setNotes("");
      onOpenChange(false);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to create appointment"));
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!customerId || !serviceId || !startTime) {
      toast.error("Please select a customer, service, and time slot");
      return;
    }
    createMutation.mutate();
  }

  const slots = availabilityQuery.data?.slots ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New Appointment</DialogTitle>
          <DialogDescription>
            Book an appointment on behalf of a customer (times in {timezone}).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Customer */}
          <div className="space-y-1.5">
            <Label htmlFor="appt-customer">Customer *</Label>
            <select
              id="appt-customer"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="flex h-9 w-full rounded-md border bg-background px-3 text-sm"
              required
            >
              <option value="">Select a customer...</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.firstName} {c.lastName} ({c.email})
                </option>
              ))}
            </select>
          </div>

          {/* Service */}
          <div className="space-y-1.5">
            <Label htmlFor="appt-service">Service *</Label>
            <select
              id="appt-service"
              value={serviceId}
              onChange={(e) => {
                setServiceId(e.target.value);
                setStaffId("");
                setStartTime("");
              }}
              className="flex h-9 w-full rounded-md border bg-background px-3 text-sm"
              required
            >
              <option value="">Select a service...</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.durationMinutes} min &middot;{" "}
                  {formatPrice(s.price, currency)})
                </option>
              ))}
            </select>
          </div>

          {/* Staff (OWNER/MANAGER only; STAFF always books for themselves) */}
          {callerRole !== "STAFF" && serviceId && (
            <div className="space-y-1.5">
              <Label htmlFor="appt-staff">Staff member</Label>
              <select
                id="appt-staff"
                value={staffId}
                onChange={(e) => {
                  setStaffId(e.target.value);
                  setStartTime("");
                }}
                className="flex h-9 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="">Any available staff</option>
                {eligibleStaff.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.user.firstName} {m.user.lastName}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Date */}
          <div className="space-y-1.5">
            <Label htmlFor="appt-date">Date *</Label>
            <Input
              id="appt-date"
              type="date"
              min={today}
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setStartTime("");
              }}
              required
            />
          </div>

          {/* Live Time Slots */}
          {serviceId && date && (
            <div className="space-y-2">
              <Label>Available time slots *</Label>

              {availabilityQuery.isLoading && (
                <div className="grid grid-cols-3 gap-2">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="h-8 w-full" />
                  ))}
                </div>
              )}

              {availabilityQuery.isError && (
                <p className="text-xs text-destructive">
                  {getApiErrorMessage(
                    availabilityQuery.error,
                    "Failed to load slots."
                  )}
                </p>
              )}

              {!availabilityQuery.isLoading &&
                !availabilityQuery.isError &&
                slots.length === 0 && (
                  <p className="rounded-md border border-dashed p-4 text-center text-xs text-muted-foreground">
                    No available slots on this date.
                  </p>
                )}

              {!availabilityQuery.isLoading &&
                !availabilityQuery.isError &&
                slots.length > 0 && (
                  <div className="grid max-h-40 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
                    {slots.map((slot) => (
                      <Button
                        key={slot.startTime}
                        type="button"
                        size="sm"
                        variant={
                          slot.startTime === startTime ? "default" : "outline"
                        }
                        onClick={() => setStartTime(slot.startTime)}
                      >
                        {formatSlotTime(slot.startTime, timezone)}
                      </Button>
                    ))}
                  </div>
                )}
            </div>
          )}

          {/* Notes */}
          <div className="space-y-1.5">
            <Label htmlFor="appt-notes">Notes (optional)</Label>
            <Textarea
              id="appt-notes"
              rows={2}
              placeholder="Internal or customer notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!startTime || createMutation.isPending}
            >
              {createMutation.isPending ? "Booking..." : "Create Appointment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
