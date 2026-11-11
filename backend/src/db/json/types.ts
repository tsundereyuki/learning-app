export type Row = any;
export type DatabaseData = Record<string, Row[]>;

export interface JsonQuery extends PromiseLike<Row[]> {
  where(condition: any): this;
  orderBy(...ordering: any[]): this;
  limit(max: number): this;
  for(...args: any[]): this;
  values(input: Row | Row[]): this;
  set(updates: Row): this;
  returning(fields?: Record<string, any>): this;
  onConflictDoUpdate(value: { target: any[]; set: Row }): this;
}

export interface JsonDb {
  select(fields?: Record<string, any>): { from(table: any): JsonQuery };
  insert(table: any): JsonQuery;
  update(table: any): JsonQuery;
  delete(table: any): JsonQuery;
  transaction<T>(callback: (tx: JsonDb) => Promise<T>): Promise<T>;
}
