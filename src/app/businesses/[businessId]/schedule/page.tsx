"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarOff, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { CreateExceptionDialog } from "@/components/schedule/create-exception-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  deleteException,
  getWorkingHours,
  listExceptions,
  updateWorkingHours,
  type WorkingHoursEntryPayload,
} from "@/features/schedule/schedule.api";
import { listStaff } from "@/features/staff/staff.api";
import { getApiErrorMessage } from "@/lib/api-error";
import { RoleGuard, useBusiness } from "@/providers/business-provider";
import type { ExceptionType } from "@/types/schedule";

interface DayRow {
  dayOfWeek: number;
  day: string;
  isClosed: boolean;
  startTime: string;
  endTime: string;
}

const EXCEPTION_LABELS: Record<ExceptionType, string> = {
  HOLIDAY: "Holiday",
  TIME_OFF: "Time Off",
  SPECIAL_HOURS: "Special Hours",
};

/**
 * Business Schedule Page (`/businesses/[businessId]/schedule`).
 * Accessible to OWNER and MANAGER roles.
 *
 * Manages:
 * 1. Normal weekly business working hours (Sun–Sat).
 * 2. Date-specific exceptions (holidays, staff time off, special hours).
 */
function ScheduleContent() {
  const business = useBusiness();
  const queryClient = useQueryClient();

  const [rows, setRows] = useState<DayRow[]>([]);
  const [exceptionDialogOpen, setExceptionDialogOpen] = useState(false);

  const hoursQuery = useQuery({
    queryKey: ["working-hours", business.id],
    queryFn: () => getWorkingHours(business.id),
  });

  const exceptionsQuery = useQuery({
    queryKey: ["exceptions", business.id],
    queryFn: () => listExceptions(business.id, { limit: 100 }),
  });

  // Load staff so we can display staff names on staff-scoped exceptions
  const staffQuery = useQuery({
    queryKey: ["staff", business.id],
    queryFn: () => listStaff(business.id, { limit: 100 }),
  });

  // Populate the 7-day editor whenever server hours load
  useEffect(() => {
    if (!hoursQuery.data) return;

    setRows(
      hoursQuery.data.schedule.map((entry) => ({
        dayOfWeek: entry.dayOfWeek,
        day: entry.day,
        isClosed: entry.isClosed,
        startTime: entry.startTime ?? "09:00",
        endTime: entry.endTime ?? "17:00",
      }))
    );
  }, [hoursQuery.data]);

  const saveHoursMutation = useMutation({
    mutationFn: (schedule: WorkingHoursEntryPayload[]) =>
      updateWorkingHours(business.id, schedule),
    onSuccess: () => {
      toast.success("Business working hours saved");
      queryClient.invalidateQueries({ queryKey: ["working-hours", business.id] });
      queryClient.invalidateQueries({ queryKey: ["public-business"] });
      queryClient.invalidateQueries({ queryKey: ["availability"] });
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to save working hours"));
    },
  });

  const deleteExceptionMutation = useMutation({
    mutationFn: (exceptionId: string) =>
      deleteException(business.id, exceptionId),
    onSuccess: () => {
      toast.success("Exception removed");
      queryClient.invalidateQueries({ queryKey: ["exceptions", business.id] });
      queryClient.invalidateQueries({ queryKey: ["availability"] });
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to delete exception"));
    },
  });

  function updateRow(dayOfWeek: number, patch: Partial<DayRow>) {
    setRows((prev) =>
      prev.map((row) =>
        row.dayOfWeek === dayOfWeek ? { ...row, ...patch } : row
      )
    );
  }

  function handleSaveHours() {
    for (const row of rows) {
      if (!row.isClosed && (!row.startTime || !row.endTime || row.startTime >= row.endTime)) {
        toast.error(`${row.day}: opening time must be before closing time`);
        return;
      }
    }

    const payload: WorkingHoursEntryPayload[] = rows.map((row) =>
      row.isClosed
        ? { dayOfWeek: row.dayOfWeek, isClosed: true }
        : {
            dayOfWeek: row.dayOfWeek,
            isClosed: false,
            startTime: row.startTime,
            endTime: row.endTime,
          }
    );

    saveHoursMutation.mutate(payload);
  }

  const staffList = staffQuery.data?.data ?? [];
  const exceptions = exceptionsQuery.data?.data ?? [];

  // Map staffId -> full name for readable exception rows
  const staffNameById = new Map(
    staffList.map((m) => [m.id, `${m.user.firstName} ${m.user.lastName}`])
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Schedule</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Configure weekly operating hours and date-specific exceptions (all
          times in {business.timezone}).
        </p>
      </div>

      {/* SECTION 1: Weekly Business Working Hours */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Weekly Working Hours</CardTitle>
          <CardDescription>
            Check the days your business is open and set opening/closing times.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-2.5">
          {hoursQuery.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 7 }).map((_, i) => (
                <Skeleton key={i} className="h-11 w-full" />
              ))}
            </div>
          ) : hoursQuery.isError ? (
            <p className="text-sm text-destructive">
              {getApiErrorMessage(hoursQuery.error, "Failed to load hours.")}
            </p>
          ) : (
            rows.map((row) => (
              <div
                key={row.dayOfWeek}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm"
              >
                <div className="flex w-36 items-center gap-2.5">
                  <input
                    type="checkbox"
                    id={`biz-day-${row.dayOfWeek}`}
                    checked={!row.isClosed}
                    onChange={(e) =>
                      updateRow(row.dayOfWeek, { isClosed: !e.target.checked })
                    }
                    className="h-4 w-4 rounded border"
                  />
                  <label
                    htmlFor={`biz-day-${row.dayOfWeek}`}
                    className="font-medium"
                  >
                    {row.day}
                  </label>
                </div>

                {row.isClosed ? (
                  <Badge variant="secondary">Closed</Badge>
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
            ))
          )}
        </CardContent>

        <CardFooter className="flex justify-end">
          <Button
            type="button"
            disabled={hoursQuery.isLoading || saveHoursMutation.isPending}
            onClick={handleSaveHours}
          >
            {saveHoursMutation.isPending ? "Saving..." : "Save Working Hours"}
          </Button>
        </CardFooter>
      </Card>

      {/* SECTION 2: Schedule Exceptions */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="text-lg">Schedule Exceptions</CardTitle>
            <CardDescription>
              Holidays, staff time off, and special operating hours override
              normal weekly schedules.
            </CardDescription>
          </div>

          <Button size="sm" onClick={() => setExceptionDialogOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            Add Exception
          </Button>
        </CardHeader>

        <CardContent>
          {exceptionsQuery.isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : exceptionsQuery.isError ? (
            <p className="text-sm text-destructive">
              {getApiErrorMessage(
                exceptionsQuery.error,
                "Failed to load exceptions."
              )}
            </p>
          ) : exceptions.length === 0 ? (
            <div className="flex flex-col items-center py-8 text-center text-sm text-muted-foreground">
              <CalendarOff className="mb-2 h-7 w-7" />
              No schedule exceptions configured yet.
            </div>
          ) : (
            <div className="divide-y">
              {exceptions.map((exc) => (
                <div
                  key={exc.id}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{exc.date}</span>
                      <Badge variant="outline">
                        {EXCEPTION_LABELS[exc.type]}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {exc.staffId
                          ? staffNameById.get(exc.staffId) ?? "Staff member"
                          : "Business-wide"}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {exc.startTime && exc.endTime
                        ? `${exc.startTime} – ${exc.endTime}`
                        : "Full day"}
                      {exc.reason ? ` · ${exc.reason}` : ""}
                    </p>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={deleteExceptionMutation.isPending}
                    onClick={() => deleteExceptionMutation.mutate(exc.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="mr-1 h-4 w-4" />
                    Delete
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <CreateExceptionDialog
        businessId={business.id}
        timezone={business.timezone}
        staffList={staffList}
        open={exceptionDialogOpen}
        onOpenChange={setExceptionDialogOpen}
      />
    </div>
  );
}

export default function SchedulePage() {
  return (
    <RoleGuard allowedRoles={["OWNER", "MANAGER"]}>
      <ScheduleContent />
    </RoleGuard>
  );
}
