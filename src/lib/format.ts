/**
 * Formatting helpers for prices, dates, and timezone-aware appointment times.
 *
 * The backend stores all appointment timestamps in UTC and gives each business
 * an IANA timezone (e.g. "America/New_York", "Europe/Paris", "UTC"). Passing
 * `timeZone` into `Intl.DateTimeFormat` displays times in the business's local
 * clock without needing heavy timezone libraries.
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

/**
 * Formats an ISO timestamp as a short time in the business's timezone
 * (e.g. "09:30 AM"). Used on availability slot buttons.
 */
export function formatSlotTime(isoString: string, timeZone = "UTC"): string {
  const date = new Date(isoString);
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      timeZone,
    }).format(date);
  } catch {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
}

/**
 * Formats an ISO timestamp as a readable date + time in the business's timezone
 * (e.g. "Wed, Dec 30, 2026, 09:30 AM").
 */
export function formatDateTime(isoString: string, timeZone = "UTC"): string {
  const date = new Date(isoString);
  try {
    return new Intl.DateTimeFormat(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone,
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

/**
 * Returns today's date as "YYYY-MM-DD" (in the given timezone) for `<input type="date" />`.
 * `en-CA` natively formats dates as YYYY-MM-DD.
 */
export function getTodayDateKey(timeZone = "UTC"): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      timeZone,
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}
