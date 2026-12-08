const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function mathRandomUuid(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * RFC 4122 v4 UUID, used for request ids and idempotency keys. Uses the Web
 * Crypto API when the runtime provides it and falls back to Math.random.
 */
export function generateUuid(): string {
  const id = globalThis.crypto?.randomUUID?.();
  return typeof id === "string" && UUID_V4.test(id) ? id.toLowerCase() : mathRandomUuid();
}
