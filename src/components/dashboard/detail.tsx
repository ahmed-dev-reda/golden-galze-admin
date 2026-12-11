"use client";

import { Button } from "@/components/ui/button";
import { useState } from "react";

export function Detail({
  label,
  value,
  dir,
  href,
}: {
  label: string;
  value: string;
  dir?: "ltr";
  href?: string;
}) {
  const [isCopied, setIsCopied] = useState(false);
  function handleCopyLocationUrl() {
    if (!href) return;
    navigator.clipboard.writeText(href);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  }
  return (
    <div>
      <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
      <dd
        dir={dir}
        className={`mt-1 text-sm ${dir === "ltr" ? "text-left" : ""}`}
      >
        {href ? (
          <span className="flex flex-col gap-1 items-start">
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-primary hover:underline"
            >
              {value}
            </a>
            <Button
              className="break-all text-[11px] "
              onClick={handleCopyLocationUrl}
            >
              {isCopied ? "تم النسخ!" : "نسخ موقع العميل"}
            </Button>
          </span>
        ) : (
          value || "—"
        )}
      </dd>
    </div>
  );
}
