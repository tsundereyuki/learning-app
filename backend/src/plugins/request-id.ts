import { Elysia } from "elysia";
import { generateId, isValidUuid } from "../lib/ids.ts";

const HEADER = "x-request-id";

/** Accepts a well-formed client request ID, otherwise assigns a new one. */
function resolveRequestId(request: Request): string {
  const headerId = request.headers.get(HEADER);
  return headerId && isValidUuid(headerId) ? headerId : generateId();
}

/**
 * Assigns the request ID on request start, so every response carries the header, including
 * errors for unmatched routes that never reach the handler lifecycle.
 */
export const requestIdPlugin = new Elysia({ name: "request-id" })
  .onRequest(({ request, set }) => {
    set.headers[HEADER] = resolveRequestId(request);
  })
  .derive({ as: "global" }, ({ request, set }) => {
    const assigned = set.headers[HEADER];
    const requestId = typeof assigned === "string" ? assigned : resolveRequestId(request);
    set.headers[HEADER] = requestId;
    return { requestId };
  });

/** Reads the request ID assigned by {@link requestIdPlugin}, if any. */
export function currentRequestId(headers: Record<string, unknown>): string | undefined {
  const value = headers[HEADER];
  return typeof value === "string" ? value : undefined;
}
