/** iOS multipart filenames may arrive percent-encoded. Decode names, not arbitrary content. */
export function decodeDisplayName(value: string): string {
  try {
    return /%[0-9a-f]{2}/i.test(value) ? decodeURIComponent(value) : value;
  } catch {
    return value;
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object") return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Decode percent-encoded `title`, `filename` and `originalFilenames` fields of
 * a JSON response. Non-plain objects (Blob, ArrayBuffer, Date) are returned
 * untouched so binary responses are never rewritten.
 */
export function normalizeDisplayNames<T>(value: T): T {
  if (Array.isArray(value)) return value.map(normalizeDisplayNames) as T;
  if (!isPlainObject(value)) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      (key === "title" || key === "filename") && typeof item === "string"
        ? decodeDisplayName(item)
        : key === "originalFilenames" && Array.isArray(item)
          ? item.map((name) => (typeof name === "string" ? decodeDisplayName(name) : name))
          : normalizeDisplayNames(item),
    ]),
  ) as T;
}
