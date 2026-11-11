import { DeleteQuery, InsertQuery, SelectQuery, UpdateQuery } from "./json/queries.ts";
import type { JsonDb } from "./json/types.ts";
import * as schema from "./schema.ts";
export { checkDbHealth } from "./json/store.ts";

const db: JsonDb = {
  select: (fields?: Record<string, any>) => ({
    from: (table: any) => new SelectQuery(fields, table),
  }),
  insert: (table: any) => new InsertQuery(table),
  update: (table: any) => new UpdateQuery(table),
  delete: (table: any) => new DeleteQuery(table),
  transaction: async <T>(callback: (tx: typeof db) => Promise<T>) => callback(db),
};

export function getDb(): JsonDb {
  return db;
}

export { schema };
