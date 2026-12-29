"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Clock, Mail, MapPin, Phone, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getPublicBusinessBySlug } from "@/features/businesses/public-businesses.api";
import { getApiErrorMessage } from "@/lib/api-error";
import { formatPrice } from "@/lib/format";

/**
 * Public Business Storefront (`/b/[slug]`).
 *
 * Displays one business's public profile, offered services, weekly working
 * hours, and active staff members from `GET /api/v1/public/businesses/:slug`.
 *
 * Next.js dynamic route `[slug]` gives us the URL segment via `useParams()`.
 */
export default function BusinessStorefrontPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const {
    data: business,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["public-business", slug],
    queryFn: () => getPublicBusinessBySlug(slug),
    enabled: Boolean(slug),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        <Skeleton className="h-52 w-full rounded-xl" />
        <Skeleton className="h-8 w-1/3" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-64 lg:col-span-2" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (isError || !business) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold">Business not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {getApiErrorMessage(
            error,
            "This business may not exist or is currently unavailable."
          )}
        </p>
        <Link
          href="/"
          className={buttonVariants({ variant: "outline", className: "mt-6" })}
        >
          Back to directory
        </Link>
      </div>
    );
  }

  const initial = business.name.charAt(0).toUpperCase();

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      {/* Back navigation */}
      <Link
        href="/"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        All businesses
      </Link>

      {/* Cover Banner */}
      <div className="relative h-48 w-full overflow-hidden rounded-xl border bg-muted sm:h-60">
        {business.coverUrl ? (
          <img
            src={business.coverUrl}
            alt={`${business.name} cover`}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-muted to-muted/40 text-lg font-medium text-muted-foreground">
            {business.name}
          </div>
        )}
      </div>

      {/* Business Header (Logo, Name, Description, Contact Details) */}
      <div className="mt-6 flex flex-col gap-4 border-b pb-6 sm:flex-row sm:items-start">
        {business.logoUrl ? (
          <img
            src={business.logoUrl}
            alt={`${business.name} logo`}
            className="h-16 w-16 shrink-0 rounded-full border object-cover"
          />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xl font-bold text-primary">
            {initial}
          </div>
        )}

        <div className="flex-1 space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">{business.name}</h1>
          {business.description && (
            <p className="text-muted-foreground">{business.description}</p>
          )}

          <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-sm text-muted-foreground">
            {business.address && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4" />
                {business.address}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Phone className="h-4 w-4" />
              {business.phone}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Mail className="h-4 w-4" />
              {business.email}
            </span>
          </div>
        </div>
      </div>

      {/* Main Content: Services on the left (2 cols), Hours + Staff on the right (1 col) */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Offered Services */}
        <section className="space-y-4 lg:col-span-2">
          <h2 className="text-xl font-semibold">Services</h2>

          {business.services.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-sm text-muted-foreground">
                This business hasn&apos;t listed any active services yet.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {business.services.map((service) => (
                <Card key={service.id}>
                  <CardContent className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <h3 className="font-semibold">{service.name}</h3>
                      {service.description && (
                        <p className="text-sm text-muted-foreground">
                          {service.description}
                        </p>
                      )}
                      <div className="flex items-center gap-3 pt-1 text-sm text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {service.durationMinutes} min
                        </span>
                        <span className="font-medium text-foreground">
                          {formatPrice(service.price, business.currency)}
                        </span>
                      </div>
                    </div>

                    {/* Links to the Phase 3 booking flow with this service preselected */}
                    <Link
                      href={`/b/${business.slug}/book?serviceId=${service.id}`}
                      className={buttonVariants({ size: "sm" })}
                    >
                      Book
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* Sidebar: Working Hours & Staff */}
        <aside className="space-y-6">
          {/* Working Hours */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Working Hours</CardTitle>
              <CardDescription>Timezone: {business.timezone}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {business.workingHours.map((item) => (
                <div
                  key={item.dayOfWeek}
                  className="flex items-center justify-between"
                >
                  <span className="text-muted-foreground">{item.day}</span>
                  {item.isClosed ? (
                    <Badge variant="secondary">Closed</Badge>
                  ) : (
                    <span className="font-medium">
                      {item.startTime} – {item.endTime}
                    </span>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Team / Staff */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="h-4 w-4" />
                Our Team
              </CardTitle>
            </CardHeader>
            <CardContent>
              {business.staff.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No staff members listed yet.
                </p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {business.staff.map((member) => (
                    <li key={member.id} className="font-medium">
                      {member.firstName} {member.lastName}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
