"use client";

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
import { addMember } from "@/features/staff/staff.api";
import { getApiErrorMessage } from "@/lib/api-error";
import type { BusinessRole } from "@/types/business";

const addMemberSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  role: z.enum(["OWNER", "MANAGER", "STAFF"]),
  status: z.enum(["ACTIVE", "INVITED"]),
});

type AddMemberFormValues = z.infer<typeof addMemberSchema>;

interface AddMemberDialogProps {
  businessId: string;
  callerRole: BusinessRole;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Modal form to add an existing ServiceFlow user as a business member
 * (STAFF, MANAGER, or OWNER).
 */
export function AddMemberDialog({
  businessId,
  callerRole,
  open,
  onOpenChange,
}: AddMemberDialogProps) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddMemberFormValues>({
    resolver: zodResolver(addMemberSchema),
    defaultValues: {
      email: "",
      role: "STAFF",
      status: "ACTIVE",
    },
  });

  const addMutation = useMutation({
    mutationFn: (values: AddMemberFormValues) => addMember(businessId, values),
    onSuccess: (member) => {
      toast.success(
        `${member.user.firstName} ${member.user.lastName} added as ${member.role}`
      );
      queryClient.invalidateQueries({ queryKey: ["members", businessId] });
      queryClient.invalidateQueries({ queryKey: ["staff", businessId] });
      queryClient.invalidateQueries({ queryKey: ["public-business"] });
      reset();
      onOpenChange(false);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to add member"));
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Member / Staff</DialogTitle>
          <DialogDescription>
            The person must already have a registered ServiceFlow account with
            this email address. Only members with the STAFF role can be assigned
            to perform services.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit((values) => addMutation.mutate(values))}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-1.5">
            <Label htmlFor="mem-email">User email *</Label>
            <Input
              id="mem-email"
              type="email"
              placeholder="teammate@example.com"
              {...register("email")}
            />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="mem-role">Role</Label>
              <select
                id="mem-role"
                {...register("role")}
                className="flex h-9 w-full rounded-md border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="STAFF">STAFF</option>
                <option value="MANAGER">MANAGER</option>
                {/* Backend blocks MANAGER from assigning OWNER */}
                {callerRole === "OWNER" && (
                  <option value="OWNER">OWNER</option>
                )}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mem-status">Initial status</Label>
              <select
                id="mem-status"
                {...register("status")}
                className="flex h-9 w-full rounded-md border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="INVITED">INVITED</option>
              </select>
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
            <Button type="submit" disabled={addMutation.isPending}>
              {addMutation.isPending ? "Adding..." : "Add Member"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
