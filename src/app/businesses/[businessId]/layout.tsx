import type { ReactNode } from "react";
import { AuthGuard } from "@/components/auth/auth-guard";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { BusinessProvider } from "@/providers/business-provider";

/**
 * Nested Next.js Layout for all `/businesses/[businessId]/*` routes.
 *
 * Layering order:
 * 1. `AuthGuard` — ensures the user is signed in.
 * 2. `BusinessProvider` — fetches the business once and verifies membership.
 * 3. `DashboardShell` — renders the persistent sidebar + workspace switcher.
 */
export default function BusinessDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <AuthGuard>
      <BusinessProvider>
        <DashboardShell>{children}</DashboardShell>
      </BusinessProvider>
    </AuthGuard>
  );
}
