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
  type StaffScheduleEntryPayload,
} from "@/features/staff/staff.api";
import { getApiErrorMessage } from "@/lib/api-error";
import type { StaffMember } from "@/types/staff";

const DAYS = [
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

function buildInitialRows(staff: StaffMember): DayRow[] {
  return DAYS.map((_, dayOfWeek) => {
    const existing = staff.workingHours.find((h) => h.dayOfWeek === dayOfWeek);
    if (existing) {
      return {
        dayOfWeek,
        isOff: existing.isOff,
        startTime: existing.startTime ?? "09:00",
        endTime: existing.endTime ?? "17:00",
      };
    }
    // Default Mon–Fri 09:00–17:00, weekends off
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    return {
      dayOfWeek,
      isOff: isWeekend,
      startTime: "09:00",
      endTime: "17:00",
    };
  });
}

interface StaffScheduleDialogProps {
  businessId: string;
  staff: StaffMember;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Modal editor for an individual staff member's weekly working hours.
 * Calls `PUT /api/v1/businesses/:id/staff/:staffId/schedule`.
 */
export function StaffScheduleDialog({
  businessId,
  staff,
  open,
  onOpenChange,
}: StaffScheduleDialogProps) {
  const queryClient = useQueryClient();
  const [rows, setRows] = useState<DayRow[]>(() => buildInitialRows(staff));

  useEffect(() => {
    if (open) {
      setRows(buildInitialRows(staff));
    }
  }, [open, staff]);

  function updateRow(dayOfWeek: number, patch: Partial<DayRow>) {
    setRows((prev) =>
      prev.map((row) =>
        row.dayOfWeek === dayOfWeek ? { ...row, ...patch } : row
      )
    );
  }

  const mutation = useMutation({
    mutationFn: () => {
      const payload: StaffScheduleEntryPayload[] = rows.map((row) =>
        row.isOff
          ? { dayOfWeek: row.dayOfWeek, isOff: true }
          : {
              dayOfWeek: row.dayOfWeek,
              isOff: false,
              startTime: row.startTime,
              endTime: row.endTime,
            }
      );
      return updateStaffSchedule(businessId, staff.id, payload);
    },
    onSuccess: () => {
      toast.success("Staff schedule saved");
      queryClient.invalidateQueries({ queryKey: ["staff", businessId] });
      onOpenChange(false);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to save staff schedule"));
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Staff Working Hours</DialogTitle>
          <DialogDescription>
            Set weekly availability for {staff.user.firstName}{" "}
            {staff.user.lastName}.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 py-2">
          {rows.map((row) => (
            <div
              key={row.dayOfWeek}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2.5 text-sm"
            >
              <label className="flex w-28 items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={!row.isOff}
                  onChange={(e) =>
                    updateRow(row.dayOfWeek, { isOff: !e.target.checked })
                  }
                  className="h-4 w-4 rounded border-input"
                />
                {DAYS[row.dayOfWeek]}
              </label>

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
                  <span className="text-xs text-muted-foreground">to</span>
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
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? "Saving..." : "Save Schedule"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
