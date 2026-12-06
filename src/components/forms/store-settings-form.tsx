"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";

import { saveStoreSettings } from "@/app/dashboard/settings/actions";
import { useToast } from "@/components/ui/toast";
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
import { Textarea } from "@/components/ui/textarea";
import {
  WORKING_DAY_OPTIONS,
  type StoreSettings,
} from "@/lib/store-settings";

export default function StoreSettingsForm({
  initialSettings,
}: {
  initialSettings: StoreSettings;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [savedSettings, setSavedSettings] = useState(initialSettings);
  const [welcomeMessage, setWelcomeMessage] = useState(
    initialSettings.welcome_message,
  );
  const [welcomeParagraph, setWelcomeParagraph] = useState(
    initialSettings.welcome_paragraph,
  );
  const [facebookUrl, setFacebookUrl] = useState(initialSettings.facebook_url);
  const [tiktokUrl, setTiktokUrl] = useState(initialSettings.tiktok_url);
  const [instagramUrl, setInstagramUrl] = useState(
    initialSettings.instagram_url,
  );
  const [youtubeUrl, setYoutubeUrl] = useState(initialSettings.youtube_url);
  const [storePhone, setStorePhone] = useState(initialSettings.store_phone);
  const [whatsappPhone, setWhatsappPhone] = useState(
    initialSettings.whatsapp_phone,
  );
  const [alternateContactPhone, setAlternateContactPhone] = useState(
    initialSettings.alternate_contact_phone,
  );
  const [cashEnabled, setCashEnabled] = useState(
    initialSettings.cash_on_delivery_enabled,
  );
  const [instapayEnabled, setInstapayEnabled] = useState(
    initialSettings.instapay_enabled,
  );
  const [instapayAccount, setInstapayAccount] = useState(
    initialSettings.instapay_account,
  );
  const [instapayPaymentLink, setInstapayPaymentLink] = useState(
    initialSettings.instapay_payment_link,
  );
  const [orderingEnabled, setOrderingEnabled] = useState(
    initialSettings.ordering_enabled,
  );
  const [storeClosedMessage, setStoreClosedMessage] = useState(
    initialSettings.store_closed_message,
  );
  const [deliveryFee, setDeliveryFee] = useState(
    String(initialSettings.delivery_fee),
  );
  const [deliveryAreas, setDeliveryAreas] = useState(
    initialSettings.delivery_areas,
  );
  const [deliveryFees, setDeliveryFees] = useState(
    initialSettings.delivery_fees,
  );
  const [newArea, setNewArea] = useState("");
  const [workingDays, setWorkingDays] = useState(
    initialSettings.working_days,
  );
  const [holidays, setHolidays] = useState(initialSettings.holidays);
  const [newHoliday, setNewHoliday] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const isDirty =
    welcomeMessage.trim() !== savedSettings.welcome_message ||
    welcomeParagraph.trim() !== savedSettings.welcome_paragraph ||
    facebookUrl.trim() !== savedSettings.facebook_url ||
    tiktokUrl.trim() !== savedSettings.tiktok_url ||
    instagramUrl.trim() !== savedSettings.instagram_url ||
    youtubeUrl.trim() !== savedSettings.youtube_url ||
    storePhone.trim() !== savedSettings.store_phone ||
    whatsappPhone.trim() !== savedSettings.whatsapp_phone ||
    alternateContactPhone.trim() !== savedSettings.alternate_contact_phone ||
    cashEnabled !== savedSettings.cash_on_delivery_enabled ||
    instapayEnabled !== savedSettings.instapay_enabled ||
    instapayAccount.trim() !== savedSettings.instapay_account ||
    instapayPaymentLink.trim() !== savedSettings.instapay_payment_link ||
    orderingEnabled !== savedSettings.ordering_enabled ||
    storeClosedMessage.trim() !== savedSettings.store_closed_message ||
    Number(deliveryFee) !== savedSettings.delivery_fee ||
    deliveryAreas.length !== savedSettings.delivery_areas.length ||
    deliveryAreas.some(
      (area, index) => area.trim() !== savedSettings.delivery_areas[index],
    ) ||
    deliveryAreas.some(
      (area) => deliveryFees[area] !== savedSettings.delivery_fees[area],
    ) ||
    workingDays.join("|") !== savedSettings.working_days.join("|") ||
    holidays.join("|") !== savedSettings.holidays.join("|");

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
    setDeliveryFees((fees) => ({ ...fees, [area]: Number(deliveryFee) }));
    setNewArea("");
    setError("");
  }

  function addHoliday() {
    const date = newHoliday.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError("اختر تاريخ الإجازة أولًا.");
      return;
    }
    if (holidays.includes(date)) {
      setError("هذا التاريخ مضاف بالفعل.");
      return;
    }
    if (holidays.length >= 60) {
      setError("لا يمكن إضافة أكثر من 60 يوم إجازة.");
      return;
    }
    setHolidays((current) => [...current, date].sort());
    setNewHoliday("");
    setError("");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setError("");

    try {
      const result = await saveStoreSettings(new FormData(event.currentTarget));
      if (result.error) {
        setError(result.error);
        toast(result.error, "error");
        return;
      }

      const updatedSettings = {
        welcome_message: welcomeMessage.trim(),
        welcome_paragraph: welcomeParagraph.trim(),
        facebook_url: facebookUrl.trim(),
        tiktok_url: tiktokUrl.trim(),
        instagram_url: instagramUrl.trim(),
        youtube_url: youtubeUrl.trim(),
        store_phone: storePhone.trim(),
        whatsapp_phone: whatsappPhone.trim(),
        alternate_contact_phone: alternateContactPhone.trim(),
        cash_on_delivery_enabled: cashEnabled,
        instapay_enabled: instapayEnabled,
        instapay_account: instapayAccount.trim(),
        instapay_payment_link: instapayPaymentLink.trim(),
        ordering_enabled: orderingEnabled,
        store_closed_message: storeClosedMessage.trim(),
        delivery_fee: Number(deliveryFee),
        delivery_areas: deliveryAreas.map((area) => area.trim()),
        delivery_fees: Object.fromEntries(
          deliveryAreas.map((area) => [
            area.trim(),
            Number(deliveryFees[area] ?? deliveryFee),
          ]),
        ),
        working_days: [...workingDays],
        holidays: [...holidays],
      };
      setSavedSettings(updatedSettings);
      setWelcomeMessage(updatedSettings.welcome_message);
      setWelcomeParagraph(updatedSettings.welcome_paragraph);
      setFacebookUrl(updatedSettings.facebook_url);
      setTiktokUrl(updatedSettings.tiktok_url);
      setInstagramUrl(updatedSettings.instagram_url);
      setYoutubeUrl(updatedSettings.youtube_url);
      setStorePhone(updatedSettings.store_phone);
      setWhatsappPhone(updatedSettings.whatsapp_phone);
      setAlternateContactPhone(updatedSettings.alternate_contact_phone);
      setCashEnabled(updatedSettings.cash_on_delivery_enabled);
      setInstapayEnabled(updatedSettings.instapay_enabled);
      setInstapayAccount(updatedSettings.instapay_account);
      setInstapayPaymentLink(updatedSettings.instapay_payment_link);
      setOrderingEnabled(updatedSettings.ordering_enabled);
      setStoreClosedMessage(updatedSettings.store_closed_message);
      setDeliveryFee(String(updatedSettings.delivery_fee));
      setDeliveryAreas(updatedSettings.delivery_areas);
      setDeliveryFees(updatedSettings.delivery_fees);
      setWorkingDays(updatedSettings.working_days);
      setHolidays(updatedSettings.holidays);
      toast("تم حفظ إعدادات المتجر بنجاح.");
      router.refresh();
    } catch {
      const message = "تعذر حفظ إعدادات المتجر، يرجى المحاولة مرة أخرى.";
      setError(message);
      toast(message, "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>نصوص الصفحة الرئيسية</CardTitle>
            <CardDescription>
              الجملتين دول بيظهروا في أعلى الصفحة الرئيسية للمتجر.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="welcome-message">عنوان الصفحة الرئيسية</Label>
              <Input
                id="welcome-message"
                name="welcome_message"
                value={welcomeMessage}
                onChange={(event) => setWelcomeMessage(event.target.value)}
                maxLength={200}
                required
                disabled={saving}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="welcome-paragraph">وصف الصفحة الرئيسية</Label>
              <Textarea
                id="welcome-paragraph"
                name="welcome_paragraph"
                value={welcomeParagraph}
                onChange={(event) => setWelcomeParagraph(event.target.value)}
                maxLength={1000}
                rows={3}
                required
                disabled={saving}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>بيانات التواصل</CardTitle>
            <CardDescription>
              تظهر أرقام التواصل المضافة في واجهة المتجر.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="store-phone">رقم المتجر</Label>
              <Input
                id="store-phone"
                name="store_phone"
                type="tel"
                dir="ltr"
                value={storePhone}
                onChange={(event) => setStorePhone(event.target.value)}
                disabled={saving}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="whatsapp-phone">رقم WhatsApp</Label>
              <Input
                id="whatsapp-phone"
                name="whatsapp_phone"
                type="tel"
                dir="ltr"
                value={whatsappPhone}
                onChange={(event) => setWhatsappPhone(event.target.value)}
                disabled={saving}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="alternate-contact-phone">
                رقم تواصل بديل (اختياري)
              </Label>
              <Input
                id="alternate-contact-phone"
                name="alternate_contact_phone"
                type="tel"
                dir="ltr"
                value={alternateContactPhone}
                onChange={(event) =>
                  setAlternateContactPhone(event.target.value)
                }
                disabled={saving}
              />
            </div>
          </CardContent>
        </Card>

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
            <CardTitle>طرق الدفع</CardTitle>
            <CardDescription>
              فعّل طرق الدفع المتاحة للعملاء. لا يُعد رفع الإيصال تأكيدًا للدفع.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <label className="flex items-center gap-3 text-sm">
              <input
                className="size-4 accent-primary"
                name="cash_on_delivery_enabled"
                type="checkbox"
                checked={cashEnabled}
                onChange={(event) => setCashEnabled(event.target.checked)}
                disabled={saving}
              />
              الدفع عند الاستلام
            </label>
            <label className="flex items-center gap-3 text-sm">
              <input
                className="size-4 accent-primary"
                name="instapay_enabled"
                type="checkbox"
                checked={instapayEnabled}
                onChange={(event) => setInstapayEnabled(event.target.checked)}
                disabled={saving}
              />
              تفعيل InstaPay
            </label>
            <div className="space-y-2">
              <Label htmlFor="instapay-account">رقم أو بيانات حساب InstaPay</Label>
              <Input
                id="instapay-account"
                name="instapay_account"
                value={instapayAccount}
                onChange={(event) => setInstapayAccount(event.target.value)}
                maxLength={200}
                required={instapayEnabled}
                disabled={saving}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="instapay-payment-link">
                رابط الدفع InstaPay (اختياري)
              </Label>
              <Input
                id="instapay-payment-link"
                name="instapay_payment_link"
                type="text"
                inputMode="url"
                dir="ltr"
                placeholder="https://ipn.eg/S/..."
                value={instapayPaymentLink}
                onChange={(event) =>
                  setInstapayPaymentLink(event.target.value)
                }
                maxLength={2048}
                disabled={saving}
              />
              <p className="text-xs text-muted-foreground">
                انسخه من تطبيق InstaPay (البروفايل ← مشاركة رابط الدفع) عشان
                العميل يفتح الحساب مباشرة.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>إتاحة استقبال الطلبات</CardTitle>
            <CardDescription>
              يمكنك إيقاف استقبال الطلبات مؤقتًا مع عرض رسالة للعملاء.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="flex items-center gap-3 text-sm">
              <input
                className="size-4 accent-primary"
                name="ordering_enabled"
                type="checkbox"
                checked={orderingEnabled}
                onChange={(event) => setOrderingEnabled(event.target.checked)}
                disabled={saving}
              />
              استقبال الطلبات مفعّل
            </label>
            <div className="space-y-2">
              <Label htmlFor="store-closed-message">
                رسالة إغلاق المتجر (اختياري)
              </Label>
              <Input
                id="store-closed-message"
                name="store_closed_message"
                value={storeClosedMessage}
                onChange={(event) =>
                  setStoreClosedMessage(event.target.value)
                }
                maxLength={300}
                disabled={saving}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>إعدادات التوصيل</CardTitle>
            <CardDescription>
              حدد سعر التوصيل لكل منطقة متاحة.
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
                  أضف كل منطقة توصيل وسعرها بشكل منفصل.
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
                <>
                  <ul className="space-y-2">
                    {deliveryAreas.map((area, index) => (
                      <li
                        key={`${index}-${area}`}
                        className="flex items-center gap-2"
                      >
                        <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                          <Input
                            value={area}
                            onChange={(event) => {
                              const value = event.target.value;
                              setDeliveryAreas((areas) =>
                                areas.map((item, itemIndex) =>
                                  itemIndex === index ? value : item,
                                ),
                              );
                              setDeliveryFees((fees) => ({
                                ...fees,
                                [value]: fees[area] ?? Number(deliveryFee),
                              }));
                            }}
                            maxLength={100}
                            required
                            disabled={saving}
                            aria-label={`منطقة التوصيل ${index + 1}`}
                          />
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            value={deliveryFees[area] ?? deliveryFee}
                            onChange={(event) =>
                              setDeliveryFees((fees) => ({
                                ...fees,
                                [area]: Number(event.target.value),
                              }))
                            }
                            required
                            disabled={saving}
                            aria-label={`سعر توصيل ${area}`}
                          />
                        </div>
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
                        <input
                          type="hidden"
                          name="delivery_areas"
                          value={area}
                        />
                      </li>
                    ))}
                  </ul>
                  <input
                    type="hidden"
                    name="delivery_fees"
                    value={JSON.stringify(
                      Object.fromEntries(
                        deliveryAreas.map((area) => [
                          area.trim(),
                          deliveryFees[area] ?? Number(deliveryFee),
                        ]),
                      ),
                    )}
                  />
                </>
              ) : (
                <p className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
                  أضف منطقة توصيل واحدة على الأقل.
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>أيام العمل والإجازات</CardTitle>
            <CardDescription>
              الأيام دي هتظهر في المتجر، والإجازات هتوقف العمل في تواريخ محددة.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="mb-2 text-sm font-medium">أيام العمل</h3>
              <div className="flex flex-wrap gap-3">
                {WORKING_DAY_OPTIONS.map((day) => {
                  const checked = workingDays.includes(day);
                  return (
                    <label
                      key={day}
                      className="flex items-center gap-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        className="size-4 accent-primary"
                        checked={checked}
                        disabled={saving}
                        onChange={() =>
                          setWorkingDays((current) =>
                            checked
                              ? current.filter((item) => item !== day)
                              : [...current, day],
                          )
                        }
                      />
                      {day}
                    </label>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                اليوم غير المحدد هيظهر مشطوب في المتجر.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-medium">أيام الإجازة</h3>
              <div className="flex flex-wrap gap-2">
                {holidays.map((date) => (
                  <span
                    key={date}
                    dir="ltr"
                    className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs"
                  >
                    {date}
                    <button
                      type="button"
                      aria-label={`حذف إجازة ${date}`}
                      disabled={saving}
                      onClick={() =>
                        setHolidays((current) =>
                          current.filter((item) => item !== date),
                        )
                      }
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  type="date"
                  value={newHoliday}
                  disabled={saving}
                  onChange={(event) => setNewHoliday(event.target.value)}
                  aria-label="تاريخ إجازة جديد"
                  className="max-w-48"
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={saving}
                  onClick={addHoliday}
                >
                  إضافة
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {workingDays.map((day) => (
        <input key={day} type="hidden" name="working_days" value={day} />
      ))}
      {holidays.map((date) => (
        <input key={date} type="hidden" name="holidays" value={date} />
      ))}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={saving || !isDirty}>
        {saving ? "جارٍ الحفظ..." : "حفظ الإعدادات"}
      </Button>
    </form>
  );
}
