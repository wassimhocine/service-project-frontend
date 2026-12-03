"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

/**
 * Wraps the app in TanStack Query's `QueryClientProvider`.
 *
 * Why `"use client"`?
 * React Context (which QueryClientProvider uses under the hood) only runs in
 * Client Components in Next.js App Router.
 *
 * Why `useState(() => new QueryClient(...))`?
 * Creating the QueryClient inside `useState` ensures each browser session gets
 * one stable cache instance that isn't recreated on re-renders or shared across
 * different users during SSR.
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Treat fetched data as fresh for 30s to avoid redundant refetches
            staleTime: 30_000,
            // Don't hammer the backend on 401/403/404 errors
            retry: 1,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
