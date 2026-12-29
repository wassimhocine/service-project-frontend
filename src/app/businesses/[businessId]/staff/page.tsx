"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Briefcase, Clock, Plus } from "lucide-react";
import { toast } from "sonner";
import { AddMemberDialog } from "@/components/staff/add-member-dialog";
import { AssignServicesDialog } from "@/components/staff/assign-services-dialog";
import { StaffScheduleDialog } from "@/components/staff/staff-schedule-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  listMembers,
  listStaff,
  updateMember,
  updateStaffStatus,
} from "@/features/staff/staff.api";
import { getApiErrorMessage } from "@/lib/api-error";
import { RoleGuard, useBusiness } from "@/providers/business-provider";
import type { BusinessRole } from "@/types/business";
import type { MembershipStatus, StaffMember } from "@/types/staff";

/**
 * Staff & Members Management Page (`/businesses/[businessId]/staff`).
 * Accessible to OWNER and MANAGER roles.
 *
 * Organized into two simple tabs:
 * - "Service Staff": manages `STAFF`-role service providers (assign services,
 *   set weekly working hours, activate/suspend).
 * - "All Members": manages all memberships (`OWNER`, `MANAGER`, `STAFF`),
 *   roles, and statuses.
 */
function StaffAndMembersContent() {
  const business = useBusiness();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<"staff" | "members">("staff");
  const [addOpen, setAddOpen] = useState(false);
  const [assigningStaff, setAssigningStaff] = useState<StaffMember | null>(null);
  const [schedulingStaff, setSchedulingStaff] = useState<StaffMember | null>(null);

  const staffQuery = useQuery({
    queryKey: ["staff", business.id],
    queryFn: () => listStaff(business.id, { limit: 100 }),
  });

  const membersQuery = useQuery({
    queryKey: ["members", business.id],
    queryFn: () => listMembers(business.id),
  });

  const staffStatusMutation = useMutation({
    mutationFn: ({
      staffId,
      status,
    }: {
      staffId: string;
      status: MembershipStatus;
    }) => updateStaffStatus(business.id, staffId, status),
    onSuccess: () => {
      toast.success("Staff status updated");
      queryClient.invalidateQueries({ queryKey: ["staff", business.id] });
      queryClient.invalidateQueries({ queryKey: ["members", business.id] });
      queryClient.invalidateQueries({ queryKey: ["public-business"] });
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to update staff status"));
    },
  });

  const memberUpdateMutation = useMutation({
    mutationFn: ({
      memberId,
      role,
      status,
    }: {
      memberId: string;
      role?: BusinessRole;
      status?: MembershipStatus;
    }) => updateMember(business.id, memberId, { role, status }),
    onSuccess: () => {
      toast.success("Member updated");
      queryClient.invalidateQueries({ queryKey: ["members", business.id] });
      queryClient.invalidateQueries({ queryKey: ["staff", business.id] });
      queryClient.invalidateQueries({ queryKey: ["public-business"] });
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to update member"));
    },
  });

  const staffList = staffQuery.data?.data ?? [];
  const membersList = membersQuery.data ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Staff &amp; Members
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage team roles, assign services to staff, and customize working
            schedules.
          </p>
        </div>

        <Button onClick={() => setAddOpen(true)}>
          <Plus className="mr-1.5 h-4 w-4" />
          Add Member
        </Button>
      </div>

      {/* Simple 2-Tab Switcher */}
      <div className="flex gap-2 border-b pb-3">
        <Button
          type="button"
          size="sm"
          variant={activeTab === "staff" ? "default" : "outline"}
          onClick={() => setActiveTab("staff")}
        >
          Service Staff ({staffList.length})
        </Button>
        <Button
          type="button"
          size="sm"
          variant={activeTab === "members" ? "default" : "outline"}
          onClick={() => setActiveTab("members")}
        >
          All Members &amp; Roles ({membersList.length})
        </Button>
      </div>

      {/* TAB 1: Service Staff */}
      {activeTab === "staff" && (
        <div className="space-y-3">
          {staffQuery.isLoading && (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          )}

          {staffQuery.isError && (
            <p className="text-sm text-destructive">
              {getApiErrorMessage(staffQuery.error, "Failed to load staff.")}
            </p>
          )}

          {!staffQuery.isLoading && !staffQuery.isError && staffList.length === 0 && (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="font-medium">No service staff yet</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Add a team member with the STAFF role so you can assign
                  services and accept bookings.
                </p>
                <Button className="mt-4" onClick={() => setAddOpen(true)}>
                  <Plus className="mr-1.5 h-4 w-4" />
                  Add Staff Member
                </Button>
              </CardContent>
            </Card>
          )}

          {staffList.map((member) => (
            <Card key={member.id}>
              <CardContent className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">
                      {member.user.firstName} {member.user.lastName}
                    </span>
                    <Badge
                      variant={
                        member.status === "ACTIVE" ? "secondary" : "outline"
                      }
                    >
                      {member.status}
                    </Badge>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    {member.user.email}
                    {member.user.phone ? ` · ${member.user.phone}` : ""}
                  </p>

                  {/* Assigned Services Badges */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {member.staffServices.length === 0 ? (
                      <span className="text-xs text-amber-600 dark:text-amber-400">
                        No services assigned yet
                      </span>
                    ) : (
                      member.staffServices.map((entry) => (
                        <Badge
                          key={entry.serviceId}
                          variant="outline"
                          className="text-xs"
                        >
                          {entry.service.name}
                        </Badge>
                      ))
                    )}
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Schedule:{" "}
                    {member.workingHours.length === 0
                      ? "Inherits business hours"
                      : `${member.workingHours.filter((h) => !h.isOff).length} custom working days`}
                  </p>
                </div>

                <div className="flex flex-wrap shrink-0 gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setAssigningStaff(member)}
                  >
                    <Briefcase className="mr-1.5 h-3.5 w-3.5" />
                    Services
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSchedulingStaff(member)}
                  >
                    <Clock className="mr-1.5 h-3.5 w-3.5" />
                    Schedule
                  </Button>
                  <Button
                    variant={
                      member.status === "ACTIVE" ? "destructive" : "outline"
                    }
                    size="sm"
                    disabled={staffStatusMutation.isPending}
                    onClick={() =>
                      staffStatusMutation.mutate({
                        staffId: member.id,
                        status:
                          member.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE",
                      })
                    }
                  >
                    {member.status === "ACTIVE" ? "Suspend" : "Activate"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* TAB 2: All Members & Roles */}
      {activeTab === "members" && (
        <div className="space-y-3">
          {membersQuery.isLoading && (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-20 w-full rounded-xl" />
            </div>
          )}

          {membersQuery.isError && (
            <p className="text-sm text-destructive">
              {getApiErrorMessage(membersQuery.error, "Failed to load members.")}
            </p>
          )}

          {membersList.map((member) => {
            // Managers cannot modify OWNER memberships (enforced by backend too)
            const lockedForManager =
              business.myRole === "MANAGER" && member.role === "OWNER";

            return (
              <Card key={member.id}>
                <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-semibold">
                      {member.user.firstName} {member.user.lastName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {member.user.email}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Role for ${member.user.email}`}
                      value={member.role}
                      disabled={
                        lockedForManager || memberUpdateMutation.isPending
                      }
                      onChange={(e) =>
                        memberUpdateMutation.mutate({
                          memberId: member.id,
                          role: e.target.value as BusinessRole,
                        })
                      }
                      className="h-8 rounded-md border bg-background px-2 text-xs font-medium disabled:opacity-50"
                    >
                      <option value="STAFF">STAFF</option>
                      <option value="MANAGER">MANAGER</option>
                      {(business.myRole === "OWNER" ||
                        member.role === "OWNER") && (
                        <option value="OWNER">OWNER</option>
                      )}
                    </select>

                    <select
                      aria-label={`Status for ${member.user.email}`}
                      value={member.status}
                      disabled={
                        lockedForManager || memberUpdateMutation.isPending
                      }
                      onChange={(e) =>
                        memberUpdateMutation.mutate({
                          memberId: member.id,
                          status: e.target.value as MembershipStatus,
                        })
                      }
                      className="h-8 rounded-md border bg-background px-2 text-xs font-medium disabled:opacity-50"
                    >
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="INVITED">INVITED</option>
                      <option value="SUSPENDED">SUSPENDED</option>
                    </select>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modals */}
      <AddMemberDialog
        businessId={business.id}
        callerRole={business.myRole}
        open={addOpen}
        onOpenChange={setAddOpen}
      />

      <AssignServicesDialog
        businessId={business.id}
        staff={assigningStaff}
        open={Boolean(assigningStaff)}
        onOpenChange={(open) => {
          if (!open) setAssigningStaff(null);
        }}
      />

      <StaffScheduleDialog
        businessId={business.id}
        staff={schedulingStaff}
        open={Boolean(schedulingStaff)}
        onOpenChange={(open) => {
          if (!open) setSchedulingStaff(null);
        }}
      />
    </div>
  );
}

export default function StaffPage() {
  return (
    <RoleGuard allowedRoles={["OWNER", "MANAGER"]}>
      <StaffAndMembersContent />
    </RoleGuard>
  );
}
