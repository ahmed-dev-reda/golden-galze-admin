"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Page params the dashboard uses for its per-group pagination. */
const PAGINATION_PARAMS = [
  "todayPage",
  "tomorrowPage",
  "thirdPage",
  "deliveredPage",
  "cancelledPage",
  "oldPage",
] as const;

/**
 * A URL-driven search field. Submitting writes `q` to the current path, keeps
 * every other filter, and resets pagination so the admin sees page one of the
 * matching rows.
 */
export function TableSearch({
  placeholder,
  className,
}: {
  placeholder: string;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current = searchParams.get("q") ?? "";
  const [value, setValue] = useState(current);
  const [syncedCurrent, setSyncedCurrent] = useState(current);

  // Keep the input in sync with back/forward navigation and the clear button.
  // Adjusting state during render is the documented alternative to an effect.
  if (current !== syncedCurrent) {
    setSyncedCurrent(current);
    setValue(current);
  }

  function navigate(next: string) {
    const params = new URLSearchParams(searchParams.toString());
    const trimmed = next.trim();

    if (trimmed) params.set("q", trimmed);
    else params.delete("q");

    for (const key of PAGINATION_PARAMS) params.delete(key);

    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  }

  return (
    <form
      role="search"
      className={`flex items-center gap-2 ${className ?? ""}`}
      onSubmit={(event) => {
        event.preventDefault();
        navigate(value);
      }}
    >
      <div className="relative min-w-0 flex-1">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          value={value}
          dir="rtl"
          aria-label={placeholder}
          placeholder={placeholder}
          className="ps-9 pe-9"
          onChange={(event) => setValue(event.target.value)}
        />
        {value && (
          <button
            type="button"
            aria-label="مسح البحث"
            className="absolute end-2 top-1/2 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
            onClick={() => {
              setValue("");
              navigate("");
            }}
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
      <Button type="submit" size="sm">
        بحث
      </Button>
    </form>
  );
}
