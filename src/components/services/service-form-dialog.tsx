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
 * `durationMinutes` is coerced from the `<input type="number">` string.
 */
const serviceFormSchema = z.object({
  name: z.string().trim().min(1, "Service name is required").max(200),
  description: z.string().trim(),
  durationMinutes: z.coerce
    .number()
    .int("Must be a whole number of minutes")
    .min(1, "At least 1 minute")
    .max(1440, "Max 24 hours (1440 min)"),
  price: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, "Use a positive number (max 2 decimals)")
    .refine((v) => Number(v) > 0, "Price must be greater than 0"),
  status: z.enum(["ACTIVE", "INACTIVE"]),
});

type ServiceFormValues = z.infer<typeof serviceFormSchema>;

interface ServiceFormDialogProps {
  businessId: string;
  currency: string;
  /** When `null`, the dialog creates a new service; otherwise it edits this one. */
  service: Service | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Reusable Create / Edit Service modal.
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
    resolver: zodResolver(serviceFormSchema) as never,
    defaultValues: {
      name: "",
      description: "",
      durationMinutes: 30,
      price: "25.00",
      status: "ACTIVE",
    },
  });

  // Populate form whenever the dialog opens for a different service
  useEffect(() => {
    if (!open) return;
    if (service) {
      reset({
        name: service.name,
        description: service.description ?? "",
        durationMinutes: service.durationMinutes,
        price: String(service.price),
        status: service.status,
      });
    } else {
      reset({
        name: "",
        description: "",
        durationMinutes: 30,
        price: "25.00",
        status: "ACTIVE",
      });
    }
  }, [open, service, reset]);

  const mutation = useMutation({
    mutationFn: (values: ServiceFormValues) => {
      if (service) {
        return updateService(businessId, service.id, {
          name: values.name,
          description: values.description || null,
          durationMinutes: values.durationMinutes,
          price: values.price,
          status: values.status,
        });
      }
      return createService(businessId, {
        name: values.name,
        description: values.description || undefined,
        durationMinutes: values.durationMinutes,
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
            {isEditing ? "Edit Service" : "Add New Service"}
          </DialogTitle>
          <DialogDescription>
            Configure the duration, price ({currency}), and availability status.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit((values) => mutation.mutate(values))}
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
              placeholder="Includes wash and style"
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
                type="text"
                inputMode="decimal"
                placeholder="25.00"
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
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending
                ? "Saving..."
                : isEditing
                  ? "Save changes"
                  : "Create Service"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
