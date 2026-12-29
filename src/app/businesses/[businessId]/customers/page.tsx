"use client";

import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { History, Mail, Pencil, Phone, Plus, Search } from "lucide-react";
import { CustomerFormDialog } from "@/components/customers/customer-form-dialog";
import { CustomerHistoryDialog } from "@/components/customers/customer-history-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { listCustomers } from "@/features/customers/customers.api";
import { getApiErrorMessage } from "@/lib/api-error";
import { useBusiness } from "@/providers/business-provider";
import type { Customer } from "@/types/customer";

const PAGE_LIMIT = 20;

/**
 * Customers CRM Page (`/businesses/[businessId]/customers`).
 *
 * - All active members (`OWNER`, `MANAGER`, `STAFF`) can search customers and
 *   view customer history.
 * - Only `OWNER` and `MANAGER` can add or edit customers (mirrors backend rules).
 */
export default function CustomersPage() {
  const business = useBusiness();
  const canManage = business.myRole !== "STAFF";

  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [historyCustomer, setHistoryCustomer] = useState<Customer | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["customers", business.id, searchQuery, page],
    queryFn: () =>
      listCustomers(business.id, {
        search: searchQuery,
        page,
        limit: PAGE_LIMIT,
      }),
  });

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    setPage(1);
    setSearchQuery(searchInput.trim());
  }

  function openCreateDialog() {
    setEditingCustomer(null);
    setFormOpen(true);
  }

  function openEditDialog(customer: Customer) {
    setEditingCustomer(customer);
    setFormOpen(true);
  }

  const customers = data?.data ?? [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Customers</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Search your customer directory, manage notes, and inspect booking
            history.
          </p>
        </div>

        {canManage && (
          <Button onClick={openCreateDialog}>
            <Plus className="mr-1.5 h-4 w-4" />
            Add Customer
          </Button>
        )}
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSearchSubmit} className="flex max-w-md gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name, email, or phone..."
            className="pl-9"
          />
        </div>
        <Button type="submit" variant="outline">
          Search
        </Button>
        {searchQuery && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setSearchInput("");
              setSearchQuery("");
              setPage(1);
            }}
          >
            Clear
          </Button>
        )}
      </form>

      {/* States */}
      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      )}

      {isError && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-center text-sm text-destructive">
          {getApiErrorMessage(error, "Failed to load customers.")}
        </div>
      )}

      {!isLoading && !isError && customers.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="font-medium">No customers found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {searchQuery
                ? `No customers matched "${searchQuery}".`
                : "Customers appear automatically when they book online, or you can add walk-ins manually."}
            </p>
            {canManage && !searchQuery && (
              <Button className="mt-4" onClick={openCreateDialog}>
                <Plus className="mr-1.5 h-4 w-4" />
                Add Customer
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {!isLoading && !isError && customers.length > 0 && (
        <>
          <div className="space-y-3">
            {customers.map((customer) => (
              <Card key={customer.id}>
                <CardContent className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">
                        {customer.firstName} {customer.lastName}
                      </span>
                      {customer.userId && (
                        <Badge variant="secondary" className="text-xs">
                          Account linked
                        </Badge>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Mail className="h-3.5 w-3.5" />
                        {customer.email}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3.5 w-3.5" />
                        {customer.phone}
                      </span>
                    </div>

                    {customer.notes && (
                      <p className="line-clamp-1 pt-0.5 text-xs text-muted-foreground">
                        Note: {customer.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setHistoryCustomer(customer)}
                    >
                      <History className="mr-1.5 h-3.5 w-3.5" />
                      History
                    </Button>
                    {canManage && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditDialog(customer)}
                      >
                        <Pencil className="mr-1.5 h-3.5 w-3.5" />
                        Edit
                      </Button>
                    )}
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

      {/* Modals */}
      {canManage && (
        <CustomerFormDialog
          businessId={business.id}
          customer={editingCustomer}
          open={formOpen}
          onOpenChange={setFormOpen}
        />
      )}

      <CustomerHistoryDialog
        businessId={business.id}
        timezone={business.timezone}
        currency={business.currency}
        customer={historyCustomer}
        open={Boolean(historyCustomer)}
        onOpenChange={(open) => {
          if (!open) setHistoryCustomer(null);
        }}
      />
    </div>
  );
}
