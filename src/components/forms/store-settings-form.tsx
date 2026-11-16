"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Plus, Trash2 } from "lucide-react";

import { saveStoreSettings } from "@/app/dashboard/settings/actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { StoreSettings } from "@/lib/store-settings";

export default function StoreSettingsForm({
  initialSettings,
}: {
  initialSettings: StoreSettings;
}) {
  const router = useRouter();
  const [savedSettings, setSavedSettings] = useState(initialSettings);
  const [facebookUrl, setFacebookUrl] = useState(initialSettings.facebook_url);
  const [tiktokUrl, setTiktokUrl] = useState(initialSettings.tiktok_url);
  const [instagramUrl, setInstagramUrl] = useState(
    initialSettings.instagram_url,
  );
  const [youtubeUrl, setYoutubeUrl] = useState(initialSettings.youtube_url);
  const [deliveryFee, setDeliveryFee] = useState(
    String(initialSettings.delivery_fee),
  );
  const [deliveryAreas, setDeliveryAreas] = useState(
    initialSettings.delivery_areas,
  );
  const [newArea, setNewArea] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const isDirty =
    facebookUrl.trim() !== savedSettings.facebook_url ||
    tiktokUrl.trim() !== savedSettings.tiktok_url ||
    instagramUrl.trim() !== savedSettings.instagram_url ||
    youtubeUrl.trim() !== savedSettings.youtube_url ||
    Number(deliveryFee) !== savedSettings.delivery_fee ||
    deliveryAreas.length !== savedSettings.delivery_areas.length ||
    deliveryAreas.some(
      (area, index) => area.trim() !== savedSettings.delivery_areas[index],
    );

  useEffect(() => {
    if (!success) return;

    const timeoutId = window.setTimeout(() => setSuccess(""), 3000);
    return () => window.clearTimeout(timeoutId);
  }, [success]);

  function addArea() {
    const area = newArea.trim();
    if (!area) {
      setError("اكتب اسم المنطقة أولًا.");
      return;
    }
    if (area.length > 100) {
      setError("اسم المنطقة يجب ألا يزيد عن 100 حرف.");
      return;
    }
    if (
      deliveryAreas.some(
        (existingArea) =>
          existingArea.toLocaleLowerCase() === area.toLocaleLowerCase(),
      )
    ) {
      setError("هذه المنطقة موجودة بالفعل.");
      return;
    }
    if (deliveryAreas.length >= 50) {
      setError("لا يمكن إضافة أكثر من 50 منطقة.");
      return;
    }

    setDeliveryAreas((areas) => [...areas, area]);
    setNewArea("");
    setError("");
    setSuccess("");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const result = await saveStoreSettings(new FormData(event.currentTarget));
      if (result.error) {
        setError(result.error);
        return;
      }

      const updatedSettings = {
        facebook_url: facebookUrl.trim(),
        tiktok_url: tiktokUrl.trim(),
        instagram_url: instagramUrl.trim(),
        youtube_url: youtubeUrl.trim(),
        delivery_fee: Number(deliveryFee),
        delivery_areas: deliveryAreas.map((area) => area.trim()),
      };
      setSavedSettings(updatedSettings);
      setFacebookUrl(updatedSettings.facebook_url);
      setTiktokUrl(updatedSettings.tiktok_url);
      setInstagramUrl(updatedSettings.instagram_url);
      setYoutubeUrl(updatedSettings.youtube_url);
      setDeliveryFee(String(updatedSettings.delivery_fee));
      setDeliveryAreas(updatedSettings.delivery_areas);
      setSuccess("تم حفظ إعدادات المتجر بنجاح.");

      router.refresh();
    } catch {
      setError("تعذر حفظ إعدادات المتجر، يرجى المحاولة مرة أخرى.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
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
                value={facebookUrl}
                onChange={(event) => setFacebookUrl(event.target.value)}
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
                value={tiktokUrl}
                onChange={(event) => setTiktokUrl(event.target.value)}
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
                value={instagramUrl}
                onChange={(event) => setInstagramUrl(event.target.value)}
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
                value={youtubeUrl}
                onChange={(event) => setYoutubeUrl(event.target.value)}
                disabled={saving}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>إعدادات التوصيل</CardTitle>
            <CardDescription>
              حدد سعر التوصيل ومناطقه داخل محافظة الإسكندرية.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="delivery-fee">سعر التوصيل (جنيه)</Label>
              <Input
                id="delivery-fee"
                name="delivery_fee"
                type="number"
                min="0"
                step="1"
                value={deliveryFee}
                onChange={(event) => setDeliveryFee(event.target.value)}
                required
                disabled={saving}
              />
            </div>

            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-medium">مناطق التوصيل</h3>
                <p className="text-sm text-muted-foreground">
                  أضف كل منطقة في الإسكندرية بشكل منفصل.
                </p>
              </div>
              <div className="flex gap-2">
                <Input
                  value={newArea}
                  onChange={(event) => setNewArea(event.target.value)}
                  placeholder="مثال: سموحة"
                  maxLength={100}
                  disabled={saving}
                  aria-label="اسم منطقة التوصيل"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={addArea}
                  disabled={saving}
                >
                  <Plus aria-hidden="true" />
                  إضافة
                </Button>
              </div>

              {deliveryAreas.length > 0 ? (
                <ul className="space-y-2">
                  {deliveryAreas.map((area, index) => (
                    <li
                      key={`${index}-${area}`}
                      className="flex items-center gap-2"
                    >
                      <Input
                        value={area}
                        onChange={(event) => {
                          const value = event.target.value;
                          setDeliveryAreas((areas) =>
                            areas.map((item, itemIndex) =>
                              itemIndex === index ? value : item,
                            ),
                          );
                        }}
                        maxLength={100}
                        required
                        disabled={saving}
                        aria-label={`منطقة التوصيل ${index + 1}`}
                      />
                      <Button
                        type="button"
                        size="icon"
                        variant="destructive"
                        onClick={() =>
                          setDeliveryAreas((areas) =>
                            areas.filter((_, itemIndex) => itemIndex !== index),
                          )
                        }
                        disabled={saving}
                        aria-label={`حذف ${area}`}
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                      <input type="hidden" name="delivery_areas" value={area} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
                  أضف منطقة توصيل واحدة على الأقل.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={saving || !isDirty}>
        {saving ? "جارٍ الحفظ..." : "حفظ الإعدادات"}
      </Button>
      {success && (
        <div
          role="status"
          aria-live="polite"
          className="fixed end-4 bottom-4 z-50 flex items-center gap-2 rounded-lg border border-green-700/30 bg-background px-4 py-3 text-sm text-green-700 shadow-lg dark:text-green-500"
        >
          <CheckCircle2 className="size-5 shrink-0" aria-hidden="true" />
          {success}
        </div>
      )}
    </form>
  );
}
