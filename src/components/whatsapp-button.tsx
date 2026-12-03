// Number comes from the `settings` table (key = 'whatsapp_number'), never
// hardcoded. Falls back to NEXT_PUBLIC_WHATSAPP_FALLBACK only if unset.
export function buildWhatsAppLink(number: string, productName?: string) {
  const message = productName
    ? `Olá! Vim pela LOJASLEO e gostaria de saber mais sobre o produto: ${productName}.`
    : "Olá! Vim pela LOJASLEO e gostaria de saber mais.";
  const clean = number.replace(/\D/g, "");
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}

export function WhatsAppButton({
  number,
  productName,
}: {
  number: string;
  productName?: string;
}) {
  return (
    <a
      href={buildWhatsAppLink(number, productName)}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-text hover:border-success hover:text-success"
    >
      Falar no WhatsApp
    </a>
  );
}
