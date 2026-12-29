"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { ServiceFormDialog } from "@/components/services/service-form-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  deactivateService,
  listServices,
  updateService,
} from "@/features/services/services.api";
import { getApiErrorMessage } from "@/lib/api-error";
import { formatPrice } from "@/lib/format";
import { RoleGuard, useBusiness } from "@/providers/business-provider";
import type { Service, ServiceStatus } from "@/types/service";

/**
 * Business Services Management Page (`/businesses/[businessId]/services`).
 *
 * Accessible to `OWNER` and `MANAGER`. Supports creating, editing,
 * deactivating (soft-delete), and re-activating services.
 */
function ServicesContent() {
  const business = useBusiness();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<ServiceStatus | "ALL">("ALL");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["services", business.id, statusFilter],
    queryFn: () =>
      listServices(business.id, {
        status: statusFilter === "ALL" ? undefined : statusFilter,
        limit: 50,
      }),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: (service: Service) =>
      service.status === "ACTIVE"
        ? deactivateService(business.id, service.id)
        : updateService(business.id, service.id, { status: "ACTIVE" }),
    onSuccess: (updated) => {
      toast.success(
        updated.status === "ACTIVE"
          ? "Service activated"
          : "Service deactivated"
      );
      queryClient.invalidateQueries({ queryKey: ["services", business.id] });
      queryClient.invalidateQueries({ queryKey: ["public-business"] });
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to update service status"));
    },
  });

  const services = data?.data ?? [];

  function openCreate() {
    setEditingService(null);
    setDialogOpen(true);
  }

  function openEdit(service: Service) {
    setEditingService(service);
    setDialogOpen(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Services</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage the services customers can book at {business.name}.
          </p>
        </div>

        <Button onClick={openCreate}>
          <Plus className="mr-1.5 h-4 w-4" />
          Add Service
        </Button>
      </div>

      {/* Simple Status Filter */}
      <div className="flex gap-2">
        {(["ALL", "ACTIVE", "INACTIVE"] as const).map((tab) => (
          <Button
            key={tab}
            size="sm"
            variant={statusFilter === tab ? "default" : "outline"}
            onClick={() => setStatusFilter(tab)}
          >
            {tab === "ALL" ? "All" : tab === "ACTIVE" ? "Active" : "Inactive"}
          </Button>
        ))}
      </div>

      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      )}

      {isError && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-center text-sm text-destructive">
          {getApiErrorMessage(error, "Failed to load services.")}
        </div>
      )}

      {!isLoading && !isError && services.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="font-medium">No services found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Add your first service so staff can be assigned and customers can
              book.
            </p>
            <Button className="mt-4" onClick={openCreate}>
              <Plus className="mr-1.5 h-4 w-4" />
              Add Service
            </Button>
          </CardContent>
        </Card>
      )}

      {!isLoading && !isError && services.length > 0 && (
        <div className="space-y-3">
          {services.map((service) => (
            <Card key={service.id}>
              <CardContent className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{service.name}</span>
                    <Badge
                      variant={
                        service.status === "ACTIVE" ? "secondary" : "outline"
                      }
                    >
                      {service.status}
                    </Badge>
                  </div>
                  {service.description && (
                    <p className="text-sm text-muted-foreground">
                      {service.description}
                    </p>
                  )}
                  <div className="flex items-center gap-3 pt-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {service.durationMinutes} min
                    </span>
                    <span className="font-medium text-foreground">
                      {formatPrice(service.price, business.currency)}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(service)}
                  >
                    <Pencil className="mr-1.5 h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={toggleStatusMutation.isPending}
                    onClick={() => toggleStatusMutation.mutate(service)}
                  >
                    {service.status === "ACTIVE" ? "Deactivate" : "Activate"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ServiceFormDialog
        businessId={business.id}
        currency={business.currency}
        service={editingService}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
      />
    </div>
  );
}

export default function BusinessServicesPage() {
  return (
    <RoleGuard allowedRoles={["OWNER", "MANAGER"]}>
      <ServicesContent />
    </RoleGuard>
  );
}
