import { DeleteQuery, InsertQuery, SelectQuery, UpdateQuery } from "./json/queries.ts";
import { transaction } from "./json/store.ts";
import type { JsonDb } from "./json/types.ts";
import * as schema from "./schema.ts";

export { checkDbHealth } from "./json/store.ts";
export { DatabaseError, isForeignKeyViolation, isUniqueViolation } from "./json/types.ts";

const db: JsonDb = {
  select: (fields?: Record<string, any>) => ({
    from: (table: any) => new SelectQuery(fields, table),
  }),
  insert: (table: any) => new InsertQuery(table),
  update: (table: any) => new UpdateQuery(table),
  delete: (table: any) => new DeleteQuery(table),
  // Atomic and isolated from other writers; see json/store.ts.
  transaction: <T>(callback: (tx: JsonDb) => Promise<T>) => transaction(() => callback(db)),
};

export function getDb(): JsonDb {
  return db;
}

export { schema };
