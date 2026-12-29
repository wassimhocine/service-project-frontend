"use client";

import { useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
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
import { Textarea } from "@/components/ui/textarea";
import {
  createService,
  updateService,
} from "@/features/services/services.api";
import { getApiErrorMessage } from "@/lib/api-error";
import type { Service } from "@/types/service";

/**
 * Mirrors `createServiceSchema` / `updateServiceSchema` on the backend.
 * Keeping `durationMinutes` and `price` as strings in the form inputs avoids
 * clunky `NaN` states while typing, then we validate & convert cleanly on submit.
 */
const serviceFormSchema = z.object({
  name: z.string().trim().min(1, "Service name is required").max(200),
  description: z.string().trim(),
  durationMinutes: z
    .string()
    .trim()
    .refine((v) => /^\d+$/.test(v), "Enter a whole number of minutes")
    .refine((v) => Number(v) >= 1 && Number(v) <= 1440, {
      message: "Duration must be between 1 and 1440 minutes",
    }),
  price: z
    .string()
    .trim()
    .refine(
      (v) => /^\d+(\.\d{1,2})?$/.test(v) && Number(v) > 0,
      "Enter a positive price with at most 2 decimal places (e.g. 25 or 25.50)"
    ),
  status: z.enum(["ACTIVE", "INACTIVE"]),
});

type ServiceFormValues = z.infer<typeof serviceFormSchema>;

interface ServiceFormDialogProps {
  businessId: string;
  currency: string;
  /** When `null`, the dialog creates a new service; otherwise it edits this service. */
  service: Service | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Reusable Create / Edit Service modal dialog.
 */
export function ServiceFormDialog({
  businessId,
  currency,
  service,
  open,
  onOpenChange,
}: ServiceFormDialogProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(service);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: {
      name: "",
      description: "",
      durationMinutes: "30",
      price: "",
      status: "ACTIVE",
    },
  });

  // Populate or clear form fields whenever the modal opens for a different service
  useEffect(() => {
    if (!open) return;

    if (service) {
      reset({
        name: service.name,
        description: service.description ?? "",
        durationMinutes: String(service.durationMinutes),
        price: String(service.price),
        status: service.status,
      });
    } else {
      reset({
        name: "",
        description: "",
        durationMinutes: "30",
        price: "",
        status: "ACTIVE",
      });
    }
  }, [open, service, reset]);

  const saveMutation = useMutation({
    mutationFn: (values: ServiceFormValues) => {
      const durationMinutes = Number(values.durationMinutes);

      if (service) {
        return updateService(businessId, service.id, {
          name: values.name,
          description: values.description || null,
          durationMinutes,
          price: values.price,
          status: values.status,
        });
      }

      return createService(businessId, {
        name: values.name,
        description: values.description || undefined,
        durationMinutes,
        price: values.price,
        status: values.status,
      });
    },
    onSuccess: () => {
      toast.success(isEditing ? "Service updated" : "Service created");
      queryClient.invalidateQueries({ queryKey: ["services", businessId] });
      queryClient.invalidateQueries({ queryKey: ["public-business"] });
      onOpenChange(false);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to save service"));
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Service" : "Add a Service"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Changes only affect future bookings — past appointments keep their snapshot price."
              : "Create a service that staff members can be assigned to perform."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit((values) => saveMutation.mutate(values))}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-1.5">
            <Label htmlFor="svc-name">Service name *</Label>
            <Input
              id="svc-name"
              placeholder="Classic Haircut"
              {...register("name")}
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="svc-desc">Description (optional)</Label>
            <Textarea
              id="svc-desc"
              rows={2}
              placeholder="Includes wash and styling..."
              {...register("description")}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="svc-duration">Duration (min) *</Label>
              <Input
                id="svc-duration"
                type="number"
                min={1}
                max={1440}
                {...register("durationMinutes")}
              />
              {errors.durationMinutes && (
                <p className="text-xs text-destructive">
                  {errors.durationMinutes.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="svc-price">Price ({currency}) *</Label>
              <Input
                id="svc-price"
                inputMode="decimal"
                placeholder="30.00"
                {...register("price")}
              />
              {errors.price && (
                <p className="text-xs text-destructive">
                  {errors.price.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="svc-status">Status</Label>
            <select
              id="svc-status"
              {...register("status")}
              className="flex h-9 w-full rounded-md border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="ACTIVE">ACTIVE (bookable)</option>
              <option value="INACTIVE">INACTIVE (hidden from booking)</option>
            </select>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saveMutation.isPending}>
              {saveMutation.isPending
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : "Create Service"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
