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
import { Textarea } from "@/components/ui/textarea";
import { useStoreSettingsForm } from "./store-settings-context";

/** Welcome copy and the optional store-wide note shown in the storefront. */
export function HomeTextsCard() {
  const { draft, saving, update } = useStoreSettingsForm();

  return (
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
            value={draft.welcomeMessage}
            onChange={(event) =>
              update("welcomeMessage", event.target.value)
            }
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
            value={draft.welcomeParagraph}
            onChange={(event) =>
              update("welcomeParagraph", event.target.value)
            }
            maxLength={1000}
            rows={3}
            required
            disabled={saving}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="store-note">ملاحظة المتجر (اختياري)</Label>
          <Textarea
            id="store-note"
            name="store_note"
            value={draft.storeNote}
            onChange={(event) => update("storeNote", event.target.value)}
            maxLength={300}
            rows={2}
            placeholder="مثال: التوصيل مجاني للمشتريات فوق 300 جنيه 🎉"
            disabled={saving}
          />
          <p className="text-xs text-muted-foreground">
            الملاحظة بتظهر في شريط أعلى كل صفحات المتجر .
            <br />
            لو عاوز تخفيها سيبها فاضية
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
