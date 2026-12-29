"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock, Pencil, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { ServiceFormDialog } from "@/components/services/service-form-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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

const PAGE_LIMIT = 20;

/**
 * Services Management Page (`/businesses/[businessId]/services`).
 * Accessible to OWNER and MANAGER roles.
 */
function ServicesContent() {
  const business = useBusiness();
  const queryClient = useQueryClient();

  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ServiceStatus | "ALL">("ALL");
  const [page, setPage] = useState(1);

  // Dialog state: `editingService === null` means creating a new service
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["services", business.id, searchQuery, statusFilter, page],
    queryFn: () =>
      listServices(business.id, {
        search: searchQuery,
        status: statusFilter === "ALL" ? undefined : statusFilter,
        page,
        limit: PAGE_LIMIT,
      }),
  });

  // Soft-deactivate (`DELETE /services/:id`) or reactivate (`PATCH /services/:id`)
  const toggleStatusMutation = useMutation({
    mutationFn: (service: Service) =>
      service.status === "ACTIVE"
        ? deactivateService(business.id, service.id)
        : updateService(business.id, service.id, { status: "ACTIVE" }),
    onSuccess: (updated) => {
      toast.success(
        updated.status === "ACTIVE"
          ? `"${updated.name}" reactivated`
          : `"${updated.name}" deactivated`
      );
      queryClient.invalidateQueries({ queryKey: ["services", business.id] });
      queryClient.invalidateQueries({ queryKey: ["public-business"] });
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to update service status"));
    },
  });

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    setPage(1);
    setSearchQuery(searchInput.trim());
  }

  function openCreateDialog() {
    setEditingService(null);
    setDialogOpen(true);
  }

  function openEditDialog(service: Service) {
    setEditingService(service);
    setDialogOpen(true);
  }

  const services = data?.data ?? [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Services</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage the services offered by {business.name}.
          </p>
        </div>

        <Button onClick={openCreateDialog}>
          <Plus className="mr-1.5 h-4 w-4" />
          Add Service
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search services..."
              className="pl-9"
            />
          </div>
          <Button type="submit" variant="outline">
            Search
          </Button>
        </form>

        <div className="flex gap-1.5">
          {(["ALL", "ACTIVE", "INACTIVE"] as const).map((status) => (
            <Button
              key={status}
              type="button"
              size="sm"
              variant={statusFilter === status ? "default" : "outline"}
              onClick={() => {
                setStatusFilter(status);
                setPage(1);
              }}
            >
              {status === "ALL" ? "All" : status === "ACTIVE" ? "Active" : "Inactive"}
            </Button>
          ))}
        </div>
      </div>

      {/* Loading / Error / Empty / List */}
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
            <Button className="mt-4" onClick={openCreateDialog}>
              <Plus className="mr-1.5 h-4 w-4" />
              Add Service
            </Button>
          </CardContent>
        </Card>
      )}

      {!isLoading && !isError && services.length > 0 && (
        <>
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
                    <div className="flex items-center gap-3 pt-0.5 text-xs text-muted-foreground">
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
                      onClick={() => openEditDialog(service)}
                    >
                      <Pencil className="mr-1.5 h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      variant={
                        service.status === "ACTIVE" ? "destructive" : "outline"
                      }
                      size="sm"
                      disabled={toggleStatusMutation.isPending}
                      onClick={() => toggleStatusMutation.mutate(service)}
                    >
                      {service.status === "ACTIVE" ? "Deactivate" : "Reactivate"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t pt-4">
              <p className="text-sm text-muted-foreground">
                Page {pagination.page} of {pagination.totalPages} (
                {pagination.total} total)
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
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

export default function ServicesPage() {
  return (
    <RoleGuard allowedRoles={["OWNER", "MANAGER"]}>
      <ServicesContent />
    </RoleGuard>
  );
}
