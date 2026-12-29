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

const addMemberFormSchema = z.object({
  email: z.string().trim().email("Please enter a valid user email").max(320),
  role: z.enum(["OWNER", "MANAGER", "STAFF"]),
  status: z.enum(["ACTIVE", "INVITED"]),
});

type AddMemberFormValues = z.infer<typeof addMemberFormSchema>;

interface AddMemberDialogProps {
  businessId: string;
  callerRole: BusinessRole;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Modal to add an existing ServiceFlow user (by email) to this business.
 * Managers can add STAFF or MANAGER; only OWNERs can add another OWNER.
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
    resolver: zodResolver(addMemberFormSchema),
    defaultValues: {
      email: "",
      role: "STAFF",
      status: "ACTIVE",
    },
  });

  const mutation = useMutation({
    mutationFn: (values: AddMemberFormValues) => addMember(businessId, values),
    onSuccess: () => {
      toast.success("Member added to business");
      queryClient.invalidateQueries({ queryKey: ["staff", businessId] });
      queryClient.invalidateQueries({ queryKey: ["members", businessId] });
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
          <DialogTitle>Add Staff or Member</DialogTitle>
          <DialogDescription>
            Enter the email of an existing ServiceFlow account to add them to
            this business.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit((values) => mutation.mutate(values))}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-1.5">
            <Label htmlFor="member-email">User email *</Label>
            <Input
              id="member-email"
              type="email"
              placeholder="alex@example.com"
              {...register("email")}
            />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="member-role">Role</Label>
              <select
                id="member-role"
                {...register("role")}
                className="flex h-9 w-full rounded-md border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="STAFF">STAFF (provides services)</option>
                <option value="MANAGER">MANAGER</option>
                {callerRole === "OWNER" && <option value="OWNER">OWNER</option>}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="member-status">Status</Label>
              <select
                id="member-status"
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
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Adding..." : "Add Member"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
