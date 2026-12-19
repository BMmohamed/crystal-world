export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

/**
 * Builds a WhatsApp chat link. `number` is international format without "+" (e.g. 9639XXXXXXXX).
 * Prefilled text goes through api.whatsapp.com/send: the wa.me short link redirects and re-encodes
 * `text`, which can turn emoji into "\u{FFFD}" on WhatsApp Web / Desktop.
 */
export function whatsappUrl(number: string, text?: string): string {
  const digits = number.replace(/\D/g, "");
  return text
    ? `https://api.whatsapp.com/send?phone=${digits}&text=${encodeURIComponent(text)}`
    : `https://wa.me/${digits}`;
}
