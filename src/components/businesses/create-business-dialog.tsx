"use client";

import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createBusiness } from "@/features/businesses/businesses.api";
import { getApiErrorMessage } from "@/lib/api-error";

/**
 * Helper schema for optional `http(s)://` URLs: allows leaving the input empty.
 */
const optionalHttpUrl = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || /^https?:\/\/.+/i.test(val),
    "Must be a valid http:// or https:// URL"
  )
  .optional();

/**
 * Mirrors the backend's `createBusinessSchema`.
 * Optional fields accept `""` in the form and are converted to `undefined`
 * before sending JSON to Express.
 */
const createBusinessFormSchema = z.object({
  name: z.string().trim().min(1, "Business name is required").max(200),
  slug: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(val),
      "Use lowercase letters, numbers, and hyphens only"
    )
    .optional(),
  email: z.string().trim().email("Please enter a valid contact email").max(320),
  phone: z.string().trim().min(1, "Phone number is required").max(30),
  address: z.string().trim().optional(),
  description: z.string().trim().optional(),
  timezone: z.string().trim().min(1, "Timezone is required").max(64),
  currency: z
    .string()
    .trim()
    .length(3, "Use a 3-letter code like USD or EUR")
    .transform((v) => v.toUpperCase()),
  logoUrl: optionalHttpUrl,
  coverUrl: optionalHttpUrl,
});

type CreateBusinessFormValues = z.infer<typeof createBusinessFormSchema>;

interface CreateBusinessDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Modal form to create a new business.
 * Automatically defaults `timezone` to the user's browser timezone.
 */
export function CreateBusinessDialog({
  open,
  onOpenChange,
}: CreateBusinessDialogProps) {
  const router = useRouter();
  const queryClient = useQueryClient();

  // Detect the user's IANA timezone (e.g. "Europe/Paris") with "UTC" fallback
  const defaultTimezone =
    typeof Intl !== "undefined"
      ? Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
      : "UTC";

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateBusinessFormValues>({
    resolver: zodResolver(createBusinessFormSchema),
    defaultValues: {
      name: "",
      slug: "",
      email: "",
      phone: "",
      address: "",
      description: "",
      timezone: defaultTimezone,
      currency: "USD",
      logoUrl: "",
      coverUrl: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: (values: CreateBusinessFormValues) =>
      createBusiness({
        name: values.name,
        slug: values.slug || undefined,
        email: values.email,
        phone: values.phone,
        address: values.address || undefined,
        description: values.description || undefined,
        timezone: values.timezone,
        currency: values.currency,
        logoUrl: values.logoUrl || undefined,
        coverUrl: values.coverUrl || undefined,
      }),
    onSuccess: (created) => {
      toast.success(`"${created.name}" created!`);
      queryClient.invalidateQueries({ queryKey: ["my-businesses"] });
      queryClient.invalidateQueries({ queryKey: ["public-businesses"] });
      reset();
      onOpenChange(false);
      // Take the new owner straight into their workspace dashboard
      router.push(`/businesses/${created.id}`);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to create business"));
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create a Business</DialogTitle>
          <DialogDescription>
            Set up a new business workspace. You&apos;ll be assigned as the
            Owner automatically.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit((values) => createMutation.mutate(values))}
          className="space-y-4"
          noValidate
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="biz-name">Business name *</Label>
              <Input
                id="biz-name"
                placeholder="Fade & Craft Barber"
                {...register("name")}
              />
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="biz-slug">Public slug (optional)</Label>
              <Input
                id="biz-slug"
                placeholder="fade-and-craft"
                {...register("slug")}
              />
              {errors.slug && (
                <p className="text-xs text-destructive">{errors.slug.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="biz-email">Contact email *</Label>
              <Input
                id="biz-email"
                type="email"
                placeholder="hello@business.com"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-xs text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="biz-phone">Phone *</Label>
              <Input
                id="biz-phone"
                type="tel"
                placeholder="+1 555 010 9999"
                {...register("phone")}
              />
              {errors.phone && (
                <p className="text-xs text-destructive">
                  {errors.phone.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="biz-address">Address (optional)</Label>
            <Input
              id="biz-address"
              placeholder="123 Main St, City"
              {...register("address")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="biz-description">Description (optional)</Label>
            <Textarea
              id="biz-description"
              rows={2}
              placeholder="Tell customers what your business offers..."
              {...register("description")}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="biz-timezone">Timezone (IANA) *</Label>
              <Input id="biz-timezone" {...register("timezone")} />
              {errors.timezone && (
                <p className="text-xs text-destructive">
                  {errors.timezone.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="biz-currency">Currency (3 letters) *</Label>
              <Input
                id="biz-currency"
                maxLength={3}
                placeholder="USD"
                {...register("currency")}
              />
              {errors.currency && (
                <p className="text-xs text-destructive">
                  {errors.currency.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="biz-logo">Logo URL (optional)</Label>
              <Input
                id="biz-logo"
                type="url"
                placeholder="https://..."
                {...register("logoUrl")}
              />
              {errors.logoUrl && (
                <p className="text-xs text-destructive">
                  {errors.logoUrl.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="biz-cover">Cover image URL (optional)</Label>
              <Input
                id="biz-cover"
                type="url"
                placeholder="https://..."
                {...register("coverUrl")}
              />
              {errors.coverUrl && (
                <p className="text-xs text-destructive">
                  {errors.coverUrl.message}
                </p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating..." : "Create Business"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
