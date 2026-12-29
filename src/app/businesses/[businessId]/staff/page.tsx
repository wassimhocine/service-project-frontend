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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { listServices } from "@/features/services/services.api";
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
 *
 * Accessible to `OWNER` and `MANAGER`.
 * - Section 1: Service Staff (`role === "STAFF"`) — assign services, edit
 *   individual weekly hours, and activate/suspend.
 * - Section 2: All Business Members (`OWNER`, `MANAGER`, `STAFF`) — manage
 *   roles and membership statuses.
 */
function StaffContent() {
  const business = useBusiness();
  const queryClient = useQueryClient();

  const [addOpen, setAddOpen] = useState(false);
  const [assigningStaff, setAssigningStaff] = useState<StaffMember | null>(
    null
  );
  const [schedulingStaff, setSchedulingStaff] = useState<StaffMember | null>(
    null
  );

  const {
    data: staffData,
    isLoading: isStaffLoading,
    isError: isStaffError,
    error: staffError,
  } = useQuery({
    queryKey: ["staff", business.id],
    queryFn: () => listStaff(business.id, { limit: 50 }),
  });

  const { data: members = [], isLoading: isMembersLoading } = useQuery({
    queryKey: ["members", business.id],
    queryFn: () => listMembers(business.id),
  });

  const { data: servicesData } = useQuery({
    queryKey: ["services", business.id, "ALL"],
    queryFn: () => listServices(business.id, { limit: 100 }),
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
      toast.success("Membership updated");
      queryClient.invalidateQueries({ queryKey: ["members", business.id] });
      queryClient.invalidateQueries({ queryKey: ["staff", business.id] });
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to update member"));
    },
  });

  const staffList = staffData?.data ?? [];
  const allServices = servicesData?.data ?? [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Staff &amp; Members
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage team roles, assign services to staff, and configure personal
            schedules.
          </p>
        </div>

        <Button onClick={() => setAddOpen(true)}>
          <Plus className="mr-1.5 h-4 w-4" />
          Add Member
        </Button>
      </div>

      {/* Section 1: Service Staff */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">
          Service Providers (STAFF) — {staffList.length}
        </h2>

        {isStaffLoading && (
          <div className="space-y-3">
            {Array.from({ length: 2 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-xl" />
            ))}
          </div>
        )}

        {isStaffError && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-center text-sm text-destructive">
            {getApiErrorMessage(staffError, "Failed to load staff.")}
          </div>
        )}

        {!isStaffLoading && !isStaffError && staffList.length === 0 && (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              No staff members yet. Click &ldquo;Add Member&rdquo; and choose
              the <strong>STAFF</strong> role to add a service provider.
            </CardContent>
          </Card>
        )}

        {!isStaffLoading &&
          !isStaffError &&
          staffList.map((member) => (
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
                  </p>

                  {/* Assigned services chips */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {member.staffServices.length === 0 ? (
                      <span className="text-xs text-muted-foreground">
                        No services assigned yet
                      </span>
                    ) : (
                      member.staffServices.map((entry) => (
                        <Badge
                          key={entry.serviceId}
                          variant="outline"
                          className="text-xs font-normal"
                        >
                          {entry.service.name}
                        </Badge>
                      ))
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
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
                    variant="outline"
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
      </section>

      {/* Section 2: All Business Members */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">All Business Members</CardTitle>
          <CardDescription>
            Owners, managers, and staff with access to this workspace.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isMembersLoading ? (
            <Skeleton className="h-20 w-full" />
          ) : (
            <div className="divide-y">
              {members.map((member) => {
                // Managers cannot modify OWNER memberships (enforced by backend too)
                const canEdit =
                  business.myRole === "OWNER" || member.role !== "OWNER";

                return (
                  <div
                    key={member.id}
                    className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-medium">
                        {member.user.firstName} {member.user.lastName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {member.user.email}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {canEdit ? (
                        <>
                          <select
                            aria-label="Member role"
                            value={member.role}
                            disabled={memberUpdateMutation.isPending}
                            onChange={(e) =>
                              memberUpdateMutation.mutate({
                                memberId: member.id,
                                role: e.target.value as BusinessRole,
                              })
                            }
                            className="h-8 rounded-md border bg-background px-2 text-xs"
                          >
                            <option value="STAFF">STAFF</option>
                            <option value="MANAGER">MANAGER</option>
                            {business.myRole === "OWNER" && (
                              <option value="OWNER">OWNER</option>
                            )}
                          </select>

                          <select
                            aria-label="Member status"
                            value={member.status}
                            disabled={memberUpdateMutation.isPending}
                            onChange={(e) =>
                              memberUpdateMutation.mutate({
                                memberId: member.id,
                                status: e.target.value as MembershipStatus,
                              })
                            }
                            className="h-8 rounded-md border bg-background px-2 text-xs"
                          >
                            <option value="ACTIVE">ACTIVE</option>
                            <option value="INVITED">INVITED</option>
                            <option value="SUSPENDED">SUSPENDED</option>
                          </select>
                        </>
                      ) : (
                        <>
                          <Badge variant="secondary">{member.role}</Badge>
                          <Badge variant="outline">{member.status}</Badge>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modals */}
      <AddMemberDialog
        businessId={business.id}
        callerRole={business.myRole}
        open={addOpen}
        onOpenChange={setAddOpen}
      />

      {assigningStaff && (
        <AssignServicesDialog
          businessId={business.id}
          staff={assigningStaff}
          services={allServices}
          open={Boolean(assigningStaff)}
          onOpenChange={(open) => {
            if (!open) setAssigningStaff(null);
          }}
        />
      )}

      {schedulingStaff && (
        <StaffScheduleDialog
          businessId={business.id}
          staff={schedulingStaff}
          open={Boolean(schedulingStaff)}
          onOpenChange={(open) => {
            if (!open) setSchedulingStaff(null);
          }}
        />
      )}
    </div>
  );
}

export default function BusinessStaffPage() {
  return (
    <RoleGuard allowedRoles={["OWNER", "MANAGER"]}>
      <StaffContent />
    </RoleGuard>
  );
}
