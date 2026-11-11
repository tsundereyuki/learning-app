import { asQuery, compare, matches } from "./conditions.ts";
import { load, mutate, persist } from "./store.ts";
import { applyDefaults, columnKey, project, revive, serialise, tableName } from "./table.ts";
import type { JsonQuery, Row } from "./types.ts";

class Query<T> implements PromiseLike<T> {
  constructor(private readonly execute: () => Promise<T>) {}
  // biome-ignore lint/suspicious/noThenProperty: Queries implement the awaitable Drizzle interface.
  then<TResult1 = T, TResult2 = never>(
    onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null,
  ) {
    return this.execute().then(onfulfilled, onrejected);
  }

  where(_condition: any) {
    return this;
  }
  orderBy(..._ordering: any[]) {
    return this;
  }
  limit(_max: number) {
    return this;
  }
  for(..._args: any[]) {
    return this;
  }
  values(_input: Row | Row[]) {
    return this;
  }
  set(_updates: Row) {
    return this;
  }
  returning(_fields?: Record<string, any>) {
    return this;
  }
  onConflictDoUpdate(_value: { target: any[]; set: Row }) {
    return this;
  }
}

export class SelectQuery extends Query<Row[]> implements JsonQuery {
  private condition: any;
  private ordering: any[] = [];
  private max?: number;
  constructor(
    private readonly selected: Record<string, any> | undefined,
    private readonly table: any,
  ) {
    super(async () => {
      const rows = (await load())[tableName(this.table)]
        .map((row) => revive(this.table, row))
        .filter((row) => matches(this.table, row, this.condition));
      for (const order of this.ordering.reverse()) {
        const query = asQuery(order).sql;
        const column = query.match(/"[^".]+"\."([^"]+)"/)?.[1];
        if (column)
          rows.sort(
            (a, b) =>
              compare(a[columnKey(this.table, column)], b[columnKey(this.table, column)]) *
              (/ desc$/i.test(query) ? -1 : 1),
          );
      }
      return (this.max === undefined ? rows : rows.slice(0, this.max)).map((row) =>
        project(row, this.selected),
      );
    });
  }
  where(condition: any) {
    this.condition = condition;
    return this;
  }
  orderBy(...ordering: any[]) {
    this.ordering = ordering;
    return this;
  }
  limit(max: number) {
    this.max = max;
    return this;
  }
}

export class InsertQuery extends Query<Row[]> implements JsonQuery {
  private inputs: Row[] = [];
  private returned?: Record<string, any>;
  private conflict?: { target: any[]; set: Row };
  constructor(private readonly table: any) {
    super(() =>
      mutate(async () => {
        const rows = (await load())[tableName(this.table)];
        const inserted: Row[] = [];
        for (const input of this.inputs) {
          const item = applyDefaults(this.table, input);
          const existing = this.conflict?.target
            ? rows.find((row) =>
                this.conflict!.target.every(
                  (column) =>
                    row[columnKey(this.table, column.name)] ===
                    item[columnKey(this.table, column.name)],
                ),
              )
            : undefined;
          if (existing) {
            Object.assign(existing, this.resolveUpdates(existing, this.conflict!.set));
            inserted.push(revive(this.table, existing));
          } else {
            rows.push(serialise(item) as Row);
            inserted.push(item);
          }
        }
        await persist();
        return inserted.map((row) => project(row, this.returned));
      }),
    );
  }
  private resolveUpdates(row: Row, updates: Row): Row {
    return Object.fromEntries(
      Object.entries(updates).map(([key, value]) => {
        if (value?.constructor?.name === "SQL" && /\+/.test(asQuery(value).sql))
          return [key, Number(row[key] || 0) + 1];
        return [key, value];
      }),
    );
  }
  values(input: Row | Row[]) {
    this.inputs = Array.isArray(input) ? input : [input];
    return this;
  }
  returning(fields?: Record<string, any>) {
    this.returned = fields;
    return this;
  }
  onConflictDoUpdate(value: { target: any[]; set: Row }) {
    this.conflict = value;
    return this;
  }
}

export class UpdateQuery extends Query<Row[]> implements JsonQuery {
  private updates: Row = {};
  private condition: any;
  private returned?: Record<string, any>;
  constructor(private readonly table: any) {
    super(() =>
      mutate(async () => {
        const rows = (await load())[tableName(this.table)];
        const updated: Row[] = [];
        for (const stored of rows) {
          const row = revive(this.table, stored);
          if (!matches(this.table, row, this.condition)) continue;
          for (const [key, value] of Object.entries(this.updates))
            if (value?.constructor?.name !== "SQL") row[key] = value;
          Object.assign(stored, serialise(row));
          updated.push(row);
        }
        await persist();
        return updated.map((row) => project(row, this.returned));
      }),
    );
  }
  set(updates: Row) {
    this.updates = updates;
    return this;
  }
  where(condition: any) {
    this.condition = condition;
    return this;
  }
  returning(fields?: Record<string, any>) {
    this.returned = fields;
    return this;
  }
}

export class DeleteQuery extends Query<Row[]> implements JsonQuery {
  private condition: any;
  private returned?: Record<string, any>;
  constructor(private readonly table: any) {
    super(() =>
      mutate(async () => {
        const store = await load();
        const rows = store[tableName(this.table)];
        const deleted = rows.filter((row) =>
          matches(this.table, revive(this.table, row), this.condition),
        );
        store[tableName(this.table)] = rows.filter(
          (row) => !matches(this.table, revive(this.table, row), this.condition),
        );
        await persist();
        return deleted.map((row) => project(revive(this.table, row), this.returned));
      }),
    );
  }
  where(condition: any) {
    this.condition = condition;
    return this;
  }
  returning(fields?: Record<string, any>) {
    this.returned = fields;
    return this;
  }
}
