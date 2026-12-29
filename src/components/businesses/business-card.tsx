import Link from "next/link";
import { MapPin } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { PublicBusiness } from "@/types/business";

/**
 * Displays a single business in the public directory grid.
 *
 * Notice we use standard `<img>` tags here instead of Next.js `<Image />`
 * because business owners can supply any external `http(s)` image URL, and
 * `<Image />` requires whitelisting every external hostname in `next.config.ts`.
 */
export function BusinessCard({ business }: { business: PublicBusiness }) {
  // First letter of the business name used as a fallback when no logo is set
  const initial = business.name.charAt(0).toUpperCase();

  return (
    <Card className="flex h-full flex-col overflow-hidden pt-0">
      {/* Cover image (or a simple muted placeholder when coverUrl is null) */}
      <div className="relative h-36 w-full bg-muted">
        {business.coverUrl ? (
          <img
            src={business.coverUrl}
            alt={`${business.name} cover`}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-muted to-muted/50 text-xs text-muted-foreground">
            {business.name}
          </div>
        )}
      </div>

      <CardHeader className="flex flex-row items-center gap-3 pb-2">
        {/* Business logo or initial badge */}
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

        <div className="min-w-0">
          <CardTitle className="truncate text-lg">{business.name}</CardTitle>
          {business.address && (
            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{business.address}</span>
            </p>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex-1">
        <p className="line-clamp-2 text-sm text-muted-foreground">
          {business.description || "No description provided yet."}
        </p>
      </CardContent>

      <CardFooter>
        <Link
          href={`/b/${business.slug}`}
          className={buttonVariants({ className: "w-full" })}
        >
          View services
        </Link>
      </CardFooter>
    </Card>
  );
}
