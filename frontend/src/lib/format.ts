type Locale = "th" | "en";

const INTL_LOCALES: Record<Locale, string> = { th: "th-TH", en: "en-US" };

/** Localized date (Thai uses the Buddhist era). Returns "" for an invalid date. */
export function formatDate(
  dateInput: string | number | Date,
  locale: Locale = "th",
  options?: Intl.DateTimeFormatOptions,
): string {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "";

  try {
    return new Intl.DateTimeFormat(INTL_LOCALES[locale], {
      year: "numeric",
      month: "short",
      day: "numeric",
      ...options,
    }).format(date);
  } catch {
    return date.toISOString().split("T")[0] ?? "";
  }
}

const BYTE_UNITS = ["B", "KB", "MB", "GB", "TB"];

/** Human readable size with binary units, e.g. `1.5 KB`. */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const exponent = Math.min(
    Math.max(Math.floor(Math.log(bytes) / Math.log(1024)), 0),
    BYTE_UNITS.length - 1,
  );
  const value = bytes / 1024 ** exponent;
  return `${value.toFixed(exponent === 0 ? 0 : 1)} ${BYTE_UNITS[exponent]}`;
}
