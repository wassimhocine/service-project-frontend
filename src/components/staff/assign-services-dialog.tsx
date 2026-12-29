"use client";

import { useEffect, useState } from "react";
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
import { Skeleton } from "@/components/ui/skeleton";
import { listServices } from "@/features/services/services.api";
import { assignStaffServices } from "@/features/staff/staff.api";
import { getApiErrorMessage } from "@/lib/api-error";
import type { StaffMember } from "@/types/staff";

interface AssignServicesDialogProps {
  businessId: string;
  staff: StaffMember | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Modal allowing Owners/Managers to check/uncheck which services a STAFF
 * member is qualified to perform (`PUT /businesses/:id/staff/:staffId/services`).
 */
export function AssignServicesDialog({
  businessId,
  staff,
  open,
  onOpenChange,
}: AssignServicesDialogProps) {
  const queryClient = useQueryClient();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Load all business services when the modal opens
  const { data: servicesData, isLoading } = useQuery({
    queryKey: ["services-all", businessId],
    queryFn: () => listServices(businessId, { limit: 100 }),
    enabled: open,
  });

  // Pre-check currently assigned services whenever `staff` changes
  useEffect(() => {
    if (open && staff) {
      setSelectedIds(staff.staffServices.map((s) => s.serviceId));
    }
  }, [open, staff]);

  const saveMutation = useMutation({
    mutationFn: () => assignStaffServices(businessId, staff!.id, selectedIds),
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

  function toggleService(serviceId: string) {
    setSelectedIds((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    );
  }

  const services = servicesData?.data ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Assign Services</DialogTitle>
          <DialogDescription>
            Choose which services{" "}
            {staff ? `${staff.user.firstName} ${staff.user.lastName}` : "this staff member"}{" "}
            can perform.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-72 space-y-2 overflow-y-auto py-2">
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : services.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No services exist yet. Create services first on the Services page.
            </p>
          ) : (
            services.map((service) => {
              const checked = selectedIds.includes(service.id);
              return (
                <label
                  key={service.id}
                  className="flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2.5 text-sm hover:bg-muted/50"
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleService(service.id)}
                      className="h-4 w-4 rounded border"
                    />
                    <span className="font-medium">{service.name}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {service.durationMinutes} min
                    {service.status === "INACTIVE" ? " (Inactive)" : ""}
                  </span>
                </label>
              );
            })
          )}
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
            disabled={!staff || saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
          >
            {saveMutation.isPending ? "Saving..." : "Save Assignments"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
