"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/providers/auth-provider";

/**
 * Route guard for pages that require an authenticated user (e.g. `/profile`,
 * `/businesses`, `/my-appointments`, `/b/[slug]/book`).
 *
 * How it works:
 * 1. While `AuthProvider` is still checking `/auth/me` (`isLoading === true`),
 *    render a centered loading state so we don't prematurely redirect.
 * 2. Once loading finishes, if `user` is `null`, redirect to `/login?next=<path>`
 *    so the user can be sent right back after signing in.
 * 3. If `user` exists, render `children` normally.
 */
export function AuthGuard({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && !user) {
      // Preserve query params (e.g. `?serviceId=...` on `/b/[slug]/book`)
      const fullPath = `${pathname}${window.location.search}`;
      const nextParam = encodeURIComponent(fullPath);
      router.replace(`/login?next=${nextParam}`);
    }
  }, [isLoading, user, pathname, router]);

  // Show a clean loading placeholder while checking session or redirecting
  if (isLoading || !user) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center">
        <p className="text-sm text-muted-foreground">Checking session...</p>
      </div>
    );
  }

  return <>{children}</>;
}
