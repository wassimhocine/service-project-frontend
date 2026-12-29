/**
 * Formats a monetary value (string or number) using the business's 3-letter
 * currency code (e.g. "USD" -> "$25.00", "EUR" -> "€25.00").
 *
 * Falls back safely if a currency code isn't recognized by `Intl.NumberFormat`.
 */
export function formatPrice(
  price: string | number,
  currency = "USD"
): string {
  const amount = Number(price);
  if (Number.isNaN(amount)) return String(price);

  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}
