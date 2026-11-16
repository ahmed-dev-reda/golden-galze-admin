"use client";

import { useState } from "react";
import { blockCustomerByPhone } from "@/app/dashboard/clients/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function BlockCustomerByPhoneForm() {
  const [phone, setPhone] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{
    error?: string;
    success?: string;
  }>({});

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    setPending(true);
    setMessage({});
    try {
      const result = await blockCustomerByPhone(phone);
      if (result.error) {
        setMessage({ error: result.error });
        return;
      }

      setPhone("");
      setMessage({ success: "تم حظر العميل بنجاح." });
    } catch {
      setMessage({
        error: "تعذر حظر العميل، يرجى المحاولة مرة أخرى.",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <label htmlFor="customer-phone-to-block" className="text-sm font-medium">
        حظر عميل برقم الهاتف
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id="customer-phone-to-block"
          type="tel"
          dir="ltr"
          inputMode="tel"
          autoComplete="tel"
          maxLength={32}
          placeholder="01xxxxxxxxx"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          required
          disabled={pending}
        />
        <Button type="submit" variant="destructive" disabled={pending}>
          {pending ? "جارٍ الحظر..." : "حظر العميل"}
        </Button>
      </div>
      {message.error && (
        <p role="alert" className="text-sm text-destructive">
          {message.error}
        </p>
      )}
      {message.success && (
        <p role="status" className="text-sm text-green-700 dark:text-green-500">
          {message.success}
        </p>
      )}
    </form>
  );
}
