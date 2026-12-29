"use client";

import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { BusinessCard } from "@/components/businesses/business-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { getPublicBusinesses } from "@/features/businesses/public-businesses.api";
import { getApiErrorMessage } from "@/lib/api-error";

const PAGE_LIMIT = 12;

/**
 * Home Page (`/`) — Public Businesses Directory.
 *
 * Uses TanStack Query (`useQuery`) to fetch a paginated list of active
 * businesses from `GET /api/v1/public/businesses`.
 *
 * Notice we keep two separate search states:
 * - `searchInput`: what the user is currently typing in the input box.
 * - `searchQuery`: the submitted search term sent to the backend.
 * This avoids firing an API request on every single keystroke.
 */
export default function HomePage() {
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);

  // Whenever `searchQuery` or `page` changes, TanStack Query automatically
  // fetches (or serves from cache) the matching page of businesses.
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["public-businesses", searchQuery, page],
    queryFn: () =>
      getPublicBusinesses({
        search: searchQuery,
        page,
        limit: PAGE_LIMIT,
      }),
  });

  function handleSearchSubmit(event: FormEvent) {
    event.preventDefault();
    setPage(1); // Always go back to page 1 for a new search
    setSearchQuery(searchInput.trim());
  }

  function handleClearSearch() {
    setSearchInput("");
    setSearchQuery("");
    setPage(1);
  }

  const businesses = data?.data ?? [];
  const pagination = data?.pagination;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      {/* Header & Search Bar */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Explore Businesses
          </h1>
          <p className="mt-1 text-muted-foreground">
            Browse local service businesses and book your next appointment.
          </p>
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className="flex w-full gap-2 sm:w-auto"
        >
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name or location..."
              className="pl-9"
            />
          </div>
          <Button type="submit">Search</Button>
          {searchQuery && (
            <Button type="button" variant="outline" onClick={handleClearSearch}>
              Clear
            </Button>
          )}
        </form>
      </div>

      {/* State 1: Loading skeletons */}
      {isLoading && (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="space-y-3 rounded-xl border p-4">
              <Skeleton className="h-32 w-full rounded-lg" />
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          ))}
        </div>
      )}

      {/* State 2: Error */}
      {isError && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-center">
          <p className="text-sm text-destructive">
            {getApiErrorMessage(error, "Failed to load businesses.")}
          </p>
        </div>
      )}

      {/* State 3: Empty */}
      {!isLoading && !isError && businesses.length === 0 && (
        <div className="rounded-lg border border-dashed p-12 text-center">
          <p className="text-base font-medium">No businesses found</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {searchQuery
              ? `No results matched "${searchQuery}". Try a different search.`
              : "There are no active businesses listed yet."}
          </p>
        </div>
      )}

      {/* State 4: Business Grid + Pagination */}
      {!isLoading && !isError && businesses.length > 0 && (
        <>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {businesses.map((business) => (
              <BusinessCard key={business.id} business={business} />
            ))}
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="mt-10 flex items-center justify-between border-t pt-6">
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
    </div>
  );
}
