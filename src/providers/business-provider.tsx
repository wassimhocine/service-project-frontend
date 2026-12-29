"use client";

import { createContext, useContext, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getBusinessById } from "@/features/businesses/businesses.api";
import { getApiErrorMessage } from "@/lib/api-error";
import type { Business, BusinessRole } from "@/types/business";

interface BusinessContextValue {
  business: Business;
}

const BusinessContext = createContext<BusinessContextValue | undefined>(
  undefined
);

/**
 * Loads the active business once inside `/businesses/[businessId]/layout.tsx`
 * and shares it with every nested dashboard page via `useBusiness()`.
 *
 * This avoids repeating `useQuery(["business", businessId])` + loading/error
 * handling on every single tab (Overview, Services, Staff, Schedule, Settings).
 */
export function BusinessProvider({ children }: { children: ReactNode }) {
  const { businessId } = useParams<{ businessId: string }>();

  const {
    data: business,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["business", businessId],
    queryFn: () => getBusinessById(businessId),
    enabled: Boolean(businessId),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-10">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !business) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold">Workspace unavailable</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {getApiErrorMessage(
            error,
            "You may not have access to this business."
          )}
        </p>
        <Link
          href="/businesses"
          className={buttonVariants({ variant: "outline", className: "mt-6" })}
        >
          Back to My Businesses
        </Link>
      </div>
    );
  }

  return (
    <BusinessContext.Provider value={{ business }}>
      {children}
    </BusinessContext.Provider>
  );
}

/**
 * Hook for any page/component inside `/businesses/[businessId]/*` to access
 * the currently loaded `business` (including `business.myRole`).
 */
export function useBusiness(): Business {
  const ctx = useContext(BusinessContext);
  if (!ctx) {
    throw new Error("useBusiness must be used inside a <BusinessProvider>");
  }
  return ctx.business;
}

/**
 * Guards a dashboard page by role (e.g. `<RoleGuard allowedRoles={["OWNER"]}>`).
 * Note: the backend always enforces permissions too — this keeps the UI clean.
 */
export function RoleGuard({
  allowedRoles,
  children,
}: {
  allowedRoles: BusinessRole[];
  children: ReactNode;
}) {
  const business = useBusiness();

  if (!allowedRoles.includes(business.myRole)) {
    return (
      <div className="rounded-lg border border-dashed p-10 text-center">
        <h2 className="text-lg font-semibold">Access restricted</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Your role ({business.myRole}) does not have permission to view this
          page.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
