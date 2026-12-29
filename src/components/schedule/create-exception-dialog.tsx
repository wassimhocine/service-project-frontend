"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
import { createException } from "@/features/schedule/schedule.api";
import { getApiErrorMessage } from "@/lib/api-error";
import { getTodayDateKey } from "@/lib/format";
import type { ExceptionType } from "@/types/schedule";
import type { StaffMember } from "@/types/staff";

interface CreateExceptionDialogProps {
  businessId: string;
  timezone: string;
  staffList: StaffMember[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Modal form to create a schedule exception (`HOLIDAY`, `TIME_OFF`, or `SPECIAL_HOURS`).
 *
 * Follows the backend's rules from `scheduling.service.ts`:
 * - `HOLIDAY`: always business-wide (`staffId: null`); full day or partial range.
 * - `TIME_OFF`: must target a specific staff member; full day or partial range.
 * - `SPECIAL_HOURS`: business-wide or staff-specific; always requires start & end time.
 */
export function CreateExceptionDialog({
  businessId,
  timezone,
  staffList,
  open,
  onOpenChange,
}: CreateExceptionDialogProps) {
  const queryClient = useQueryClient();
  const today = getTodayDateKey(timezone);

  const [type, setType] = useState<ExceptionType>("HOLIDAY");
  const [date, setDate] = useState(today);
  const [staffId, setStaffId] = useState("");
  const [allDay, setAllDay] = useState(true);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("13:00");
  const [reason, setReason] = useState("");

  const createMutation = useMutation({
    mutationFn: () => {
      const needsTimeRange = type === "SPECIAL_HOURS" || !allDay;

      return createException(businessId, {
        type,
        date,
        staffId: type === "HOLIDAY" ? null : staffId || null,
        ...(needsTimeRange ? { startTime, endTime } : {}),
        reason: reason.trim() || undefined,
      });
    },
    onSuccess: () => {
      toast.success("Schedule exception added");
      queryClient.invalidateQueries({ queryKey: ["exceptions", businessId] });
      queryClient.invalidateQueries({ queryKey: ["availability"] });
      setReason("");
      onOpenChange(false);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to add exception"));
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();

    if (!date) {
      toast.error("Please select a date");
      return;
    }

    if (type === "TIME_OFF" && !staffId) {
      toast.error("Please choose a staff member for time off");
      return;
    }

    const needsTimeRange = type === "SPECIAL_HOURS" || !allDay;
    if (needsTimeRange && (!startTime || !endTime || startTime >= endTime)) {
      toast.error("Start time must be before end time");
      return;
    }

    createMutation.mutate();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Schedule Exception</DialogTitle>
          <DialogDescription>
            Override normal weekly hours for a specific date (holidays, staff
            time off, or special hours).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="exc-type">Type</Label>
              <select
                id="exc-type"
                value={type}
                onChange={(e) => {
                  const next = e.target.value as ExceptionType;
                  setType(next);
                  if (next === "HOLIDAY") setStaffId("");
                  if (next === "SPECIAL_HOURS") setAllDay(false);
                }}
                className="flex h-9 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="HOLIDAY">Holiday (Business-wide)</option>
                <option value="TIME_OFF">Staff Time Off</option>
                <option value="SPECIAL_HOURS">Special Hours</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="exc-date">Date *</Label>
              <Input
                id="exc-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Staff picker: hidden for HOLIDAY, required for TIME_OFF, optional for SPECIAL_HOURS */}
          {type !== "HOLIDAY" && (
            <div className="space-y-1.5">
              <Label htmlFor="exc-staff">
                Staff member {type === "TIME_OFF" ? "*" : "(optional)"}
              </Label>
              <select
                id="exc-staff"
                value={staffId}
                onChange={(e) => setStaffId(e.target.value)}
                className="flex h-9 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="">
                  {type === "TIME_OFF"
                    ? "Select a staff member..."
                    : "Entire business (business-wide)"}
                </option>
                {staffList.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.user.firstName} {member.user.lastName}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Full-day toggle (only for HOLIDAY and TIME_OFF; SPECIAL_HOURS always needs times) */}
          {type !== "SPECIAL_HOURS" && (
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={allDay}
                onChange={(e) => setAllDay(e.target.checked)}
                className="h-4 w-4 rounded border"
              />
              Full day
            </label>
          )}

          {(type === "SPECIAL_HOURS" || !allDay) && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="exc-start">Start time *</Label>
                <Input
                  id="exc-start"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="exc-end">End time *</Label>
                <Input
                  id="exc-end"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="exc-reason">Reason (optional)</Label>
            <Input
              id="exc-reason"
              placeholder="e.g. New Year's Day, Dentist appointment"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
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
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Saving..." : "Add Exception"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
