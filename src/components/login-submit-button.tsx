"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LoginSubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button className="w-full" type="submit" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="ml-2 size-4 animate-spin" />
          جاري تسجيل الدخول...
        </>
      ) : (
        "تسجيل الدخول"
      )}
    </Button>
  );
}
