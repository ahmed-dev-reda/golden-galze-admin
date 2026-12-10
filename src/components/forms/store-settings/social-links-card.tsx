"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useStoreSettingsForm } from "./store-settings-context";

/** Social media links shown in the storefront. */
export function SocialLinksCard() {
  const { draft, saving, update } = useStoreSettingsForm();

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
            name="facebook_url"
            type="url"
            dir="ltr"
            placeholder="https://facebook.com/..."
            value={draft.facebookUrl}
            onChange={(event) => update("facebookUrl", event.target.value)}
            disabled={saving}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tiktok-url">TikTok</Label>
          <Input
            id="tiktok-url"
            name="tiktok_url"
            type="url"
            dir="ltr"
            placeholder="https://tiktok.com/@..."
            value={draft.tiktokUrl}
            onChange={(event) => update("tiktokUrl", event.target.value)}
            disabled={saving}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="instagram-url">Instagram</Label>
          <Input
            id="instagram-url"
            name="instagram_url"
            type="url"
            dir="ltr"
            placeholder="https://instagram.com/..."
            value={draft.instagramUrl}
            onChange={(event) => update("instagramUrl", event.target.value)}
            disabled={saving}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="youtube-url">YouTube</Label>
          <Input
            id="youtube-url"
            name="youtube_url"
            type="url"
            dir="ltr"
            placeholder="https://youtube.com/..."
            value={draft.youtubeUrl}
            onChange={(event) => update("youtubeUrl", event.target.value)}
            disabled={saving}
          />
        </div>
      </CardContent>
    </Card>
  );
}
