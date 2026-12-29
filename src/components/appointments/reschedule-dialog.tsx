"use client";

import { useState } from "react";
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
import {
  getAvailability,
  rescheduleAppointment,
} from "@/features/appointments/appointments.api";
import { getApiErrorMessage } from "@/lib/api-error";
import { formatSlotTime, getTodayDateKey } from "@/lib/format";
import type { Appointment } from "@/types/appointment";

interface RescheduleDialogProps {
  appointment: Appointment;
  timezone: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Modal dialog allowing a customer (or staff member) to pick a new date &
 * available time slot for an existing appointment.
 *
 * Notice we pass `staffId: appointment.staffId` to `getAvailability` because
 * rescheduling keeps the same assigned staff member and service.
 */
export function RescheduleDialog({
  appointment,
  timezone,
  open,
  onOpenChange,
}: RescheduleDialogProps) {
  const queryClient = useQueryClient();
  const today = getTodayDateKey(timezone);

  const [date, setDate] = useState(today);
  const [selectedStartTime, setSelectedStartTime] = useState("");

  const { data, isLoading, isError, error } = useQuery({
    queryKey: [
      "availability",
      appointment.businessId,
      appointment.serviceId,
      appointment.staffId,
      date,
    ],
    queryFn: () =>
      getAvailability(appointment.businessId, {
        date,
        serviceId: appointment.serviceId,
        staffId: appointment.staffId,
      }),
    enabled: open && Boolean(date),
  });

  const rescheduleMutation = useMutation({
    mutationFn: () =>
      rescheduleAppointment(
        appointment.businessId,
        appointment.id,
        selectedStartTime
      ),
    onSuccess: () => {
      toast.success("Appointment rescheduled");
      queryClient.invalidateQueries({ queryKey: ["my-appointments"] });
      queryClient.invalidateQueries({ queryKey: ["business-appointments"] });
      queryClient.invalidateQueries({
        queryKey: ["business-overview-appointments"],
      });
      queryClient.invalidateQueries({ queryKey: ["availability"] });
      setSelectedStartTime("");
      onOpenChange(false);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to reschedule appointment"));
    },
  });

  const slots = data?.slots ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reschedule Appointment</DialogTitle>
          <DialogDescription>
            Pick a new date and time for {appointment.service.name} (shown in{" "}
            {timezone}).
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="reschedule-date">New date</Label>
            <Input
              id="reschedule-date"
              type="date"
              min={today}
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setSelectedStartTime("");
              }}
            />
          </div>

          <div className="space-y-2">
            <Label>Available times</Label>

            {isLoading && (
              <div className="grid grid-cols-3 gap-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-9 w-full" />
                ))}
              </div>
            )}

            {isError && (
              <p className="text-sm text-destructive">
                {getApiErrorMessage(error, "Could not load slots.")}
              </p>
            )}

            {!isLoading && !isError && slots.length === 0 && (
              <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
                No free slots on this date.
              </p>
            )}

            {!isLoading && !isError && slots.length > 0 && (
              <div className="grid max-h-48 grid-cols-3 gap-2 overflow-y-auto pr-1">
                {slots.map((slot) => (
                  <Button
                    key={slot.startTime}
                    type="button"
                    size="sm"
                    variant={
                      slot.startTime === selectedStartTime
                        ? "default"
                        : "outline"
                    }
                    onClick={() => setSelectedStartTime(slot.startTime)}
                  >
                    {formatSlotTime(slot.startTime, timezone)}
                  </Button>
                ))}
              </div>
            )}
          </div>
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
            type="button"
            disabled={!selectedStartTime || rescheduleMutation.isPending}
            onClick={() => rescheduleMutation.mutate()}
          >
            {rescheduleMutation.isPending ? "Saving..." : "Confirm new time"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
