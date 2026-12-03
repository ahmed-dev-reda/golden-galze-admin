import { FaWhatsapp } from "react-icons/fa";

/** Build a safe wa.me link from the customer's phone number. */
function whatsappHref(phone: string) {
  const digits = phone.replace(/[^\d]/g, "");
  if (digits.length < 8 || digits.length > 15) return null;

  // Egyptian mobile numbers are stored as 01xxxxxxxxx.
  const international = digits.startsWith("0")
    ? `20${digits.slice(1)}`
    : digits;
  return `https://wa.me/${international}`;
}

export function WhatsAppOrderButton({ phone }: { phone: string }) {
  const href = whatsappHref(phone);
  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title="فتح محادثة واتساب مع العميل"
      aria-label="واتساب العميل"
      className="inline-flex size-8 items-center justify-center rounded-md border border-emerald-600/40 text-emerald-700 transition-colors hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
    >
      <FaWhatsapp size={20} />
    </a>
  );
}
