"use client";

import { useEffect, useState } from "react";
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
import {
  updateStaffSchedule,
  type StaffScheduleEntry,
} from "@/features/staff/staff.api";
import { getApiErrorMessage } from "@/lib/api-error";
import type { StaffMember } from "@/types/staff";

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

interface DayRow {
  dayOfWeek: number;
  isOff: boolean;
  startTime: string;
  endTime: string;
}

/** Builds a clean 7-day grid from a staff member's saved working hours. */
function buildInitialRows(staff: StaffMember): DayRow[] {
  return DAY_NAMES.map((_, dayOfWeek) => {
    const existing = staff.workingHours.find((h) => h.dayOfWeek === dayOfWeek);
    if (!existing) {
      // Default to Mon–Fri 09:00–17:00, Sun/Sat off when configuring for the first time
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      return {
        dayOfWeek,
        isOff: isWeekend,
        startTime: "09:00",
        endTime: "17:00",
      };
    }

    return {
      dayOfWeek,
      isOff: existing.isOff,
      startTime: existing.startTime ?? "09:00",
      endTime: existing.endTime ?? "17:00",
    };
  });
}

interface StaffScheduleDialogProps {
  businessId: string;
  staff: StaffMember | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Modal editor for an individual staff member's weekly working schedule
 * (`PUT /businesses/:id/staff/:staffId/schedule`).
 *
 * Also lets you clear their custom schedule (`schedule: []`) so they simply
 * inherit the business's normal working hours.
 */
export function StaffScheduleDialog({
  businessId,
  staff,
  open,
  onOpenChange,
}: StaffScheduleDialogProps) {
  const queryClient = useQueryClient();
  const [rows, setRows] = useState<DayRow[]>([]);

  useEffect(() => {
    if (open && staff) {
      setRows(buildInitialRows(staff));
    }
  }, [open, staff]);

  const saveMutation = useMutation({
    mutationFn: (schedule: StaffScheduleEntry[]) =>
      updateStaffSchedule(businessId, staff!.id, schedule),
    onSuccess: () => {
      toast.success("Staff schedule saved");
      queryClient.invalidateQueries({ queryKey: ["staff", businessId] });
      queryClient.invalidateQueries({ queryKey: ["availability"] });
      onOpenChange(false);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to save staff schedule"));
    },
  });

  function updateRow(dayOfWeek: number, patch: Partial<DayRow>) {
    setRows((prev) =>
      prev.map((row) =>
        row.dayOfWeek === dayOfWeek ? { ...row, ...patch } : row
      )
    );
  }

  function handleSave() {
    // Simple validation: every working day must have startTime < endTime
    for (const row of rows) {
      if (!row.isOff && (!row.startTime || !row.endTime || row.startTime >= row.endTime)) {
        toast.error(`${DAY_NAMES[row.dayOfWeek]}: start time must be before end time`);
        return;
      }
    }

    const payload: StaffScheduleEntry[] = rows.map((row) =>
      row.isOff
        ? { dayOfWeek: row.dayOfWeek, isOff: true }
        : {
            dayOfWeek: row.dayOfWeek,
            isOff: false,
            startTime: row.startTime,
            endTime: row.endTime,
          }
    );

    saveMutation.mutate(payload);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Staff Working Schedule</DialogTitle>
          <DialogDescription>
            Customize weekly hours for{" "}
            {staff ? `${staff.user.firstName} ${staff.user.lastName}` : "this staff member"}.
            Custom hours are bounded by the business&apos;s operating hours.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2.5 py-2">
          {rows.map((row) => (
            <div
              key={row.dayOfWeek}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm"
            >
              <div className="flex w-32 items-center gap-2">
                <input
                  type="checkbox"
                  id={`staff-day-${row.dayOfWeek}`}
                  checked={!row.isOff}
                  onChange={(e) =>
                    updateRow(row.dayOfWeek, { isOff: !e.target.checked })
                  }
                  className="h-4 w-4 rounded border"
                />
                <label
                  htmlFor={`staff-day-${row.dayOfWeek}`}
                  className="font-medium"
                >
                  {DAY_NAMES[row.dayOfWeek]}
                </label>
              </div>

              {row.isOff ? (
                <span className="text-xs text-muted-foreground">Day off</span>
              ) : (
                <div className="flex items-center gap-2">
                  <Input
                    type="time"
                    value={row.startTime}
                    onChange={(e) =>
                      updateRow(row.dayOfWeek, { startTime: e.target.value })
                    }
                    className="h-8 w-28"
                  />
                  <span className="text-muted-foreground">–</span>
                  <Input
                    type="time"
                    value={row.endTime}
                    onChange={(e) =>
                      updateRow(row.dayOfWeek, { endTime: e.target.value })
                    }
                    className="h-8 w-28"
                  />
                </div>
              )}
            </div>
          ))}
        </div>

        <DialogFooter className="sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={!staff || saveMutation.isPending}
            onClick={() => saveMutation.mutate([])}
          >
            Inherit business hours
          </Button>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!staff || saveMutation.isPending}
              onClick={handleSave}
            >
              {saveMutation.isPending ? "Saving..." : "Save Schedule"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
