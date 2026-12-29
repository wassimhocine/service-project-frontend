"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Building2, ExternalLink, Plus } from "lucide-react";
import { AuthGuard } from "@/components/auth/auth-guard";
import { CreateBusinessDialog } from "@/components/businesses/create-business-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { listMyBusinesses } from "@/features/businesses/businesses.api";
import { getApiErrorMessage } from "@/lib/api-error";

/**
 * Workspace Picker Page (`/businesses`).
 *
 * Lists every business where the signed-in user is an ACTIVE member
 * (`OWNER`, `MANAGER`, or `STAFF`), and lets them create a new business.
 */
function MyBusinessesContent() {
  const [createOpen, setCreateOpen] = useState(false);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["my-businesses"],
    queryFn: listMyBusinesses,
  });

  const businesses = data ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Businesses</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Select a workspace to manage appointments, services, staff, and
            schedules.
          </p>
        </div>

        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="mr-1.5 h-4 w-4" />
          Create Business
        </Button>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-48 w-full rounded-xl" />
          ))}
        </div>
      )}

      {isError && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-center text-sm text-destructive">
          {getApiErrorMessage(error, "Failed to load your businesses.")}
        </div>
      )}

      {!isLoading && !isError && businesses.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center py-14 text-center">
            <Building2 className="h-10 w-10 text-muted-foreground" />
            <p className="mt-3 font-medium">No business workspaces yet</p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Create your first business to start managing services, staff, and
              online bookings.
            </p>
            <Button className="mt-5" onClick={() => setCreateOpen(true)}>
              <Plus className="mr-1.5 h-4 w-4" />
              Create your first business
            </Button>
          </CardContent>
        </Card>
      )}

      {!isLoading && !isError && businesses.length > 0 && (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {businesses.map((business) => {
            const initial = business.name.charAt(0).toUpperCase();
            return (
              <Card key={business.id} className="flex flex-col">
                <CardHeader className="flex flex-row items-start gap-3">
                  {business.logoUrl ? (
                    <img
                      src={business.logoUrl}
                      alt={`${business.name} logo`}
                      className="h-11 w-11 shrink-0 rounded-full border object-cover"
                    />
                  ) : (
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                      {initial}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <CardTitle className="truncate text-lg">
                      {business.name}
                    </CardTitle>
                    <CardDescription className="truncate">
                      /b/{business.slug}
                    </CardDescription>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Badge variant="secondary">{business.myRole}</Badge>
                      {business.status === "SUSPENDED" && (
                        <Badge variant="destructive">SUSPENDED</Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="flex-1 text-sm text-muted-foreground">
                  <p className="line-clamp-2">
                    {business.description || "No description yet."}
                  </p>
                </CardContent>

                <CardFooter className="flex gap-2">
                  <Link
                    href={`/businesses/${business.id}`}
                    className={buttonVariants({ className: "flex-1" })}
                  >
                    Open Dashboard
                  </Link>
                  <Link
                    href={`/b/${business.slug}`}
                    title="View public storefront"
                    className={buttonVariants({
                      variant: "outline",
                      size: "icon",
                    })}
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Link>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      <CreateBusinessDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}

export default function MyBusinessesPage() {
  return (
    <AuthGuard>
      <MyBusinessesContent />
    </AuthGuard>
  );
}
