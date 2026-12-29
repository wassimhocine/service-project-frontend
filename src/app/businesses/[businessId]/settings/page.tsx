"use client";

import { useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { updateBusiness } from "@/features/businesses/businesses.api";
import { getApiErrorMessage } from "@/lib/api-error";
import { RoleGuard, useBusiness } from "@/providers/business-provider";

const optionalHttpUrl = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || /^https?:\/\/.+/i.test(val),
    "Must be a valid http:// or https:// URL"
  );

/**
 * Mirrors `updateBusinessSchema` on the backend.
 * Empty strings for nullable fields (`description`, `address`, `logoUrl`, `coverUrl`)
 * are sent as `null` so owners can clear them cleanly.
 */
const settingsSchema = z.object({
  name: z.string().trim().min(1, "Business name is required").max(200),
  slug: z
    .string()
    .trim()
    .min(2, "Slug must be at least 2 characters")
    .max(120)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Use lowercase letters, numbers, and hyphens only"
    ),
  description: z.string().trim(),
  email: z.string().trim().email("Invalid email address").max(320),
  phone: z.string().trim().min(1, "Phone is required").max(30),
  address: z.string().trim(),
  logoUrl: optionalHttpUrl,
  coverUrl: optionalHttpUrl,
  timezone: z.string().trim().min(1, "Timezone is required").max(64),
  currency: z
    .string()
    .trim()
    .length(3, "Use a 3-letter code like USD or EUR")
    .transform((v) => v.toUpperCase()),
  status: z.enum(["ACTIVE", "SUSPENDED"]),
});

type SettingsFormValues = z.infer<typeof settingsSchema>;

function SettingsForm() {
  const business = useBusiness();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isDirty },
  } = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      name: business.name,
      slug: business.slug,
      description: business.description ?? "",
      email: business.email,
      phone: business.phone,
      address: business.address ?? "",
      logoUrl: business.logoUrl ?? "",
      coverUrl: business.coverUrl ?? "",
      timezone: business.timezone,
      currency: business.currency,
      status: business.status,
    },
  });

  // Keep form synced when the user switches businesses via the sidebar switcher
  useEffect(() => {
    reset({
      name: business.name,
      slug: business.slug,
      description: business.description ?? "",
      email: business.email,
      phone: business.phone,
      address: business.address ?? "",
      logoUrl: business.logoUrl ?? "",
      coverUrl: business.coverUrl ?? "",
      timezone: business.timezone,
      currency: business.currency,
      status: business.status,
    });
  }, [business, reset]);

  const updateMutation = useMutation({
    mutationFn: (values: SettingsFormValues) =>
      updateBusiness(business.id, {
        name: values.name,
        slug: values.slug,
        description: values.description || null,
        email: values.email,
        phone: values.phone,
        address: values.address || null,
        logoUrl: values.logoUrl || null,
        coverUrl: values.coverUrl || null,
        timezone: values.timezone,
        currency: values.currency,
        status: values.status,
      }),
    onSuccess: () => {
      toast.success("Business settings saved");
      // Invalidate all queries that display this business (including `myRole`)
      queryClient.invalidateQueries({ queryKey: ["business", business.id] });
      queryClient.invalidateQueries({ queryKey: ["my-businesses"] });
      queryClient.invalidateQueries({ queryKey: ["public-businesses"] });
      queryClient.invalidateQueries({ queryKey: ["public-business"] });
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to save settings"));
    },
  });

  // Watch image URLs so we can show a small live preview as the owner pastes a URL
  const logoPreview = watch("logoUrl");
  const coverPreview = watch("coverUrl");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Business Settings</CardTitle>
        <CardDescription>
          Manage your public profile, contact information, images, and
          operational status.
        </CardDescription>
      </CardHeader>

      <form
        onSubmit={handleSubmit((values) => updateMutation.mutate(values))}
        noValidate
      >
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="set-name">Business name</Label>
              <Input id="set-name" {...register("name")} />
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="set-slug">Public slug (/b/slug)</Label>
              <Input id="set-slug" {...register("slug")} />
              {errors.slug && (
                <p className="text-xs text-destructive">{errors.slug.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="set-description">Description</Label>
            <Textarea id="set-description" rows={3} {...register("description")} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="set-email">Contact email</Label>
              <Input id="set-email" type="email" {...register("email")} />
              {errors.email && (
                <p className="text-xs text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="set-phone">Contact phone</Label>
              <Input id="set-phone" type="tel" {...register("phone")} />
              {errors.phone && (
                <p className="text-xs text-destructive">
                  {errors.phone.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="set-address">Address</Label>
            <Input id="set-address" {...register("address")} />
          </div>

          {/* Branding Images */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="set-logo">Logo URL</Label>
              <Input
                id="set-logo"
                type="url"
                placeholder="https://..."
                {...register("logoUrl")}
              />
              {errors.logoUrl && (
                <p className="text-xs text-destructive">
                  {errors.logoUrl.message}
                </p>
              )}
              {logoPreview && /^https?:\/\//i.test(logoPreview) && (
                <img
                  src={logoPreview}
                  alt="Logo preview"
                  className="h-12 w-12 rounded-full border object-cover"
                />
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="set-cover">Cover image URL</Label>
              <Input
                id="set-cover"
                type="url"
                placeholder="https://..."
                {...register("coverUrl")}
              />
              {errors.coverUrl && (
                <p className="text-xs text-destructive">
                  {errors.coverUrl.message}
                </p>
              )}
              {coverPreview && /^https?:\/\//i.test(coverPreview) && (
                <img
                  src={coverPreview}
                  alt="Cover preview"
                  className="h-20 w-full rounded-md border object-cover"
                />
              )}
            </div>
          </div>

          {/* Locale & Status */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="set-timezone">Timezone (IANA)</Label>
              <Input id="set-timezone" {...register("timezone")} />
              {errors.timezone && (
                <p className="text-xs text-destructive">
                  {errors.timezone.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="set-currency">Currency</Label>
              <Input id="set-currency" maxLength={3} {...register("currency")} />
              {errors.currency && (
                <p className="text-xs text-destructive">
                  {errors.currency.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="set-status">Status</Label>
              <select
                id="set-status"
                {...register("status")}
                className="flex h-9 w-full rounded-md border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="SUSPENDED">SUSPENDED</option>
              </select>
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex justify-end pt-6">
          <Button
            type="submit"
            disabled={!isDirty || updateMutation.isPending}
          >
            {updateMutation.isPending ? "Saving..." : "Save Settings"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

/**
 * Business Settings Page (`/businesses/[businessId]/settings`) — OWNER only.
 */
export default function BusinessSettingsPage() {
  return (
    <RoleGuard allowedRoles={["OWNER"]}>
      <SettingsForm />
    </RoleGuard>
  );
}
