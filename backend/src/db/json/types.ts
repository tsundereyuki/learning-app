export type Row = any;
export type DatabaseData = Record<string, Row[]>;

export interface JsonQuery extends PromiseLike<Row[]> {
  where(condition: any): this;
  orderBy(...ordering: any[]): this;
  limit(max: number): this;
  offset(count: number): this;
  for(...args: any[]): this;
  values(input: Row | Row[]): this;
  set(updates: Row): this;
  returning(fields?: Record<string, any>): this;
  onConflictDoUpdate(value: { target: any | any[]; set: Row; where?: any }): this;
  onConflictDoNothing(value?: { target?: any | any[] }): this;
}

export interface JsonDb {
  select(fields?: Record<string, any>): { from(table: any): JsonQuery };
  insert(table: any): JsonQuery;
  update(table: any): JsonQuery;
  delete(table: any): JsonQuery;
  transaction<T>(callback: (tx: JsonDb) => Promise<T>): Promise<T>;
}

/** PostgreSQL SQLSTATE codes raised by the JSON store for constraint violations. */
export const SQLSTATE = {
  notNullViolation: "23502",
  foreignKeyViolation: "23503",
  uniqueViolation: "23505",
} as const;

/** Constraint violation with the same `code` / `constraint` fields the postgres driver reports. */
export class DatabaseError extends Error {
  constructor(
    public readonly code: (typeof SQLSTATE)[keyof typeof SQLSTATE],
    message: string,
    public readonly constraint?: string,
    public readonly table?: string,
  ) {
    super(message);
    this.name = "DatabaseError";
  }
}

export function isUniqueViolation(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === SQLSTATE.uniqueViolation;
}

export function isForeignKeyViolation(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === SQLSTATE.foreignKeyViolation;
}
