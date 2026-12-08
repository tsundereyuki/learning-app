import { Elysia } from "elysia";
import { generateId, isValidUuid } from "../lib/ids.ts";

export const requestIdPlugin = new Elysia({ name: "request-id" }).derive(
  { as: "global" },
  ({ request, set }) => {
    const headerId = request.headers.get("x-request-id");
    const requestId = headerId && isValidUuid(headerId) ? headerId : generateId();
    // Set up front so error responses carry the header too.
    set.headers["x-request-id"] = requestId;
    return { requestId };
  },
);
