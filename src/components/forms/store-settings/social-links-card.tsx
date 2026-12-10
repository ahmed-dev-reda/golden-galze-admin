"use client";

import { useFormContext } from "react-hook-form";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { StoreSettingsFormValues } from "@/lib/validations/store-settings";

import { FieldError } from "../field-error";

/** Social media links shown in the storefront. */
export function SocialLinksCard() {
  const {
    register,
    formState: { errors, isSubmitting },
  } = useFormContext<StoreSettingsFormValues>();

  return (
    <Card>
      <CardHeader>
        <CardTitle>منصات التواصل الاجتماعي</CardTitle>
        <CardDescription>
          أضف روابط صفحات المتجر. يمكنك ترك أي منصة فارغة.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="facebook-url">Facebook</Label>
          <Input
            id="facebook-url"
            type="url"
            dir="ltr"
            placeholder="https://facebook.com/..."
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.facebookUrl)}
            {...register("facebookUrl")}
          />
          <FieldError message={errors.facebookUrl?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tiktok-url">TikTok</Label>
          <Input
            id="tiktok-url"
            type="url"
            dir="ltr"
            placeholder="https://tiktok.com/@..."
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.tiktokUrl)}
            {...register("tiktokUrl")}
          />
          <FieldError message={errors.tiktokUrl?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="instagram-url">Instagram</Label>
          <Input
            id="instagram-url"
            type="url"
            dir="ltr"
            placeholder="https://instagram.com/..."
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.instagramUrl)}
            {...register("instagramUrl")}
          />
          <FieldError message={errors.instagramUrl?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="youtube-url">YouTube</Label>
          <Input
            id="youtube-url"
            type="url"
            dir="ltr"
            placeholder="https://youtube.com/..."
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.youtubeUrl)}
            {...register("youtubeUrl")}
          />
          <FieldError message={errors.youtubeUrl?.message} />
        </div>
      </CardContent>
    </Card>
  );
}
