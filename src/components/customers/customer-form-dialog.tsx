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
  createCustomer,
  updateCustomer,
} from "@/features/customers/customers.api";
import { getApiErrorMessage } from "@/lib/api-error";
import type { Customer } from "@/types/customer";

/**
 * Mirrors `createCustomerSchema` / `updateCustomerSchema` on the backend.
 */
const customerFormSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(100),
  lastName: z.string().trim().min(1, "Last name is required").max(100),
  email: z.string().trim().email("Please enter a valid email").max(320),
  phone: z.string().trim().min(1, "Phone number is required").max(30),
  notes: z.string().trim(),
});

type CustomerFormValues = z.infer<typeof customerFormSchema>;

interface CustomerFormDialogProps {
  businessId: string;
  /** `null` creates a new customer; otherwise edits this existing customer. */
  customer: Customer | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Reusable Add / Edit Customer modal dialog (OWNER and MANAGER only).
 */
export function CustomerFormDialog({
  businessId,
  customer,
  open,
  onOpenChange,
}: CustomerFormDialogProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(customer);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      notes: "",
    },
  });

  useEffect(() => {
    if (!open) return;

    if (customer) {
      reset({
        firstName: customer.firstName,
        lastName: customer.lastName,
        email: customer.email,
        phone: customer.phone,
        notes: customer.notes ?? "",
      });
    } else {
      reset({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        notes: "",
      });
    }
  }, [open, customer, reset]);

  const saveMutation = useMutation({
    mutationFn: (values: CustomerFormValues) => {
      if (customer) {
        return updateCustomer(businessId, customer.id, {
          firstName: values.firstName,
          lastName: values.lastName,
          email: values.email,
          phone: values.phone,
          notes: values.notes || null,
        });
      }

      return createCustomer(businessId, {
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        phone: values.phone,
        notes: values.notes || undefined,
      });
    },
    onSuccess: () => {
      toast.success(isEditing ? "Customer updated" : "Customer added");
      queryClient.invalidateQueries({ queryKey: ["customers", businessId] });
      onOpenChange(false);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to save customer"));
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Customer" : "Add Walk-in Customer"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update this customer's contact details or internal notes."
              : "If this email already matches a registered ServiceFlow user, the account links automatically."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit((values) => saveMutation.mutate(values))}
          className="space-y-4"
          noValidate
        >
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="cust-first">First name *</Label>
              <Input id="cust-first" {...register("firstName")} />
              {errors.firstName && (
                <p className="text-xs text-destructive">
                  {errors.firstName.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cust-last">Last name *</Label>
              <Input id="cust-last" {...register("lastName")} />
              {errors.lastName && (
                <p className="text-xs text-destructive">
                  {errors.lastName.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cust-email">Email *</Label>
            <Input
              id="cust-email"
              type="email"
              placeholder="customer@example.com"
              {...register("email")}
            />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cust-phone">Phone *</Label>
            <Input
              id="cust-phone"
              type="tel"
              placeholder="+1 555 010 2222"
              {...register("phone")}
            />
            {errors.phone && (
              <p className="text-xs text-destructive">{errors.phone.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cust-notes">Internal notes (optional)</Label>
            <Textarea
              id="cust-notes"
              rows={3}
              placeholder="Preferences, allergies, special requests..."
              {...register("notes")}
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
            <Button type="submit" disabled={saveMutation.isPending}>
              {saveMutation.isPending
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : "Add Customer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
