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
import { assignStaffServices } from "@/features/staff/staff.api";
import { getApiErrorMessage } from "@/lib/api-error";
import type { Service } from "@/types/service";
import type { StaffMember } from "@/types/staff";

interface AssignServicesDialogProps {
  businessId: string;
  staff: StaffMember;
  services: Service[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Simple checkbox modal for assigning which services a STAFF member provides.
 * Calls `PUT /api/v1/businesses/:id/staff/:staffId/services` with the full
 * array of selected `serviceIds`.
 */
export function AssignServicesDialog({
  businessId,
  staff,
  services,
  open,
  onOpenChange,
}: AssignServicesDialogProps) {
  const queryClient = useQueryClient();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    if (open) {
      setSelectedIds(staff.staffServices.map((s) => s.serviceId));
    }
  }, [open, staff]);

  function toggleService(serviceId: string) {
    setSelectedIds((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    );
  }

  const mutation = useMutation({
    mutationFn: () => assignStaffServices(businessId, staff.id, selectedIds),
    onSuccess: () => {
      toast.success("Assigned services updated");
      queryClient.invalidateQueries({ queryKey: ["staff", businessId] });
      queryClient.invalidateQueries({ queryKey: ["public-business"] });
      onOpenChange(false);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to assign services"));
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Assign Services</DialogTitle>
          <DialogDescription>
            Choose which services {staff.user.firstName} {staff.user.lastName}{" "}
            can perform.
          </DialogDescription>
        </DialogHeader>

        {services.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Create at least one service first in the Services tab.
          </p>
        ) : (
          <div className="max-h-64 space-y-2 overflow-y-auto py-2">
            {services.map((service) => {
              const checked = selectedIds.includes(service.id);
              return (
                <label
                  key={service.id}
                  className="flex cursor-pointer items-center justify-between rounded-lg border p-3 hover:bg-muted/50"
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleService(service.id)}
                      className="h-4 w-4 rounded border-input"
                    />
                    <span className="text-sm font-medium">{service.name}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {service.durationMinutes} min
                  </span>
                </label>
              );
            })}
          </div>
        )}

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
            {mutation.isPending ? "Saving..." : "Save Assignments"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
