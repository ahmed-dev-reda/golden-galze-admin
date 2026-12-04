import { parseAddressParts } from "@/lib/order-format";

type Props = {
  address: string;
  compact?: boolean;
};

/** Renders the stored address as separate labeled rows. */
export function OrderAddress({ address, compact = false }: Props) {
  const parts = parseAddressParts(address);

  if (parts.length === 0) {
    return <span className="text-muted-foreground">—</span>;
  }

  if (compact) {
    const text = parts
      .map((part) => (part.label ? `${part.label}: ${part.value}` : part.value))
      .join(" · ");

    return (
      <span className="line-clamp-2 text-xs text-muted-foreground" title={text}>
        {text}
      </span>
    );
  }

  return (
    <div className="space-y-1.5">
      {parts.map((part, index) => (
        <div
          key={`${part.label}-${index}`}
          className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5"
        >
          {part.label && (
            <span className="text-xs font-semibold text-muted-foreground">
              {part.label}:
            </span>
          )}
          <span className="text-sm">{part.value}</span>
        </div>
      ))}
    </div>
  );
}
