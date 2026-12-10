"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { blockCustomerByPhone } from "@/app/dashboard/clients/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import {
  blockCustomerByPhoneFormSchema,
  type BlockCustomerByPhoneFormValues,
} from "@/lib/validations/customer";

import { FieldError } from "@/components/forms/field-error";

export default function BlockCustomerByPhoneForm() {
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<BlockCustomerByPhoneFormValues>({
    resolver: zodResolver(blockCustomerByPhoneFormSchema),
    defaultValues: { phone: "" },
  });

  async function onSubmit(values: BlockCustomerByPhoneFormValues) {
    try {
      const result = await blockCustomerByPhone(values.phone);
      if (result.error) {
        setError("root", { message: result.error });
        return;
      }

      reset();
      toast("تم حظر العميل بنجاح.");
    } catch {
      setError("root", {
        message: "تعذر حظر العميل، يرجى المحاولة مرة أخرى.",
      });
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-3"
      noValidate
    >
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
          disabled={isSubmitting}
          aria-invalid={Boolean(errors.phone)}
          {...register("phone")}
        />
        <Button type="submit" variant="destructive" disabled={isSubmitting}>
          {isSubmitting ? "جارٍ الحظر..." : "حظر العميل"}
        </Button>
      </div>
      <FieldError message={errors.phone?.message} />
      <FieldError message={errors.root?.message} />
    </form>
  );
}
