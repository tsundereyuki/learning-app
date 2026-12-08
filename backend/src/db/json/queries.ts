import type { SQL } from "drizzle-orm";
import { getTableConfig } from "drizzle-orm/pg-core";
import * as schema from "../schema.ts";
import { asQuery, compare, matches, ordering } from "./conditions.ts";
import { load, mutate, persist } from "./store.ts";
import {
  applyDefaults,
  columnKey,
  project,
  revive,
  serialise,
  tableName,
  tableNames,
} from "./table.ts";
import type { DatabaseData, JsonQuery, Row } from "./types.ts";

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
  // Row locks are meaningless for the single-process JSON store.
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

function isSql(value: unknown): boolean {
  return (value as any)?.constructor?.name === "SQL";
}

export class SelectQuery extends Query<Row[]> implements JsonQuery {
  private condition: any;
  private orderings: any[] = [];
  private max?: number;
  constructor(
    private readonly selected: Record<string, any> | undefined,
    private readonly table: any,
  ) {
    super(async () => {
      const rows = (await load())[tableName(this.table)]
        .map((row) => revive(this.table, row))
        .filter((row) => matches(this.table, row, this.condition));
      const sorts = this.orderings.map((order) => ordering(this.table, order));
      if (sorts.length > 0) {
        rows.sort((a, b) => {
          for (const { key, descending } of sorts) {
            const order = compare(a[key], b[key]);
            if (order !== 0) return descending ? -order : order;
          }
          return 0;
        });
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
  orderBy(...orderings: any[]) {
    this.orderings = orderings;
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
          const conflict = this.conflict;
          const existing = conflict
            ? rows.find((row) =>
                conflict.target.every((column) => {
                  const key = columnKey(this.table, column.name);
                  return row[key] === serialise(item[key]);
                }),
              )
            : undefined;
          if (existing && conflict) {
            Object.assign(existing, serialise(this.resolveUpdates(existing, conflict.set)));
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
  // Supports the `column + 1` counter increments used by the quota service.
  private resolveUpdates(row: Row, updates: Row): Row {
    return Object.fromEntries(
      Object.entries(updates)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => {
          if (!isSql(value)) return [key, value];
          const increment = asQuery(value as SQL).sql.match(/\+\s*(\d+)\s*$/);
          if (!increment) throw new Error("JSON store only supports `column + n` conflict updates");
          return [key, Number(row[key] || 0) + Number(increment[1])];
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
          // Like Drizzle, undefined values are skipped. SQL values (e.g. sql`detail`) keep
          // the current value, which is the only form the services use.
          for (const [key, value] of Object.entries(this.updates)) {
            if (value !== undefined && !isSql(value)) row[key] = value;
          }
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

interface ForeignKeyLink {
  child: string;
  childKeys: string[];
  parentKeys: string[];
  onDelete: string | undefined;
}

let foreignKeysByParent: Map<string, ForeignKeyLink[]> | null = null;

// PostgreSQL enforces ON DELETE actions; the JSON store mirrors them from the schema.
function foreignKeysReferencing(parent: string): ForeignKeyLink[] {
  if (!foreignKeysByParent) {
    foreignKeysByParent = new Map();
    for (const child of tableNames) {
      const childTable = (schema as Record<string, any>)[child];
      for (const foreignKey of getTableConfig(childTable).foreignKeys) {
        const reference = foreignKey.reference();
        const parentName = tableName(reference.foreignTable);
        const links = foreignKeysByParent.get(parentName) ?? [];
        links.push({
          child,
          childKeys: reference.columns.map((column) => columnKey(childTable, column.name)),
          parentKeys: reference.foreignColumns.map((column) =>
            columnKey(reference.foreignTable, column.name),
          ),
          onDelete: foreignKey.onDelete,
        });
        foreignKeysByParent.set(parentName, links);
      }
    }
  }
  return foreignKeysByParent.get(parent) ?? [];
}

function removeRows(store: DatabaseData, table: string, doomed: Set<Row>): void {
  if (doomed.size === 0) return;
  store[table] = store[table].filter((row) => !doomed.has(row));
  for (const link of foreignKeysReferencing(table)) {
    const references = (row: Row) =>
      [...doomed].some((parent) =>
        link.childKeys.every(
          (key, index) => row[key] != null && row[key] === parent[link.parentKeys[index]],
        ),
      );
    const children = store[link.child].filter(references);
    if (link.onDelete === "cascade") {
      removeRows(store, link.child, new Set(children));
    } else if (link.onDelete === "set null") {
      for (const row of children) for (const key of link.childKeys) row[key] = null;
    }
  }
}

export class DeleteQuery extends Query<Row[]> implements JsonQuery {
  private condition: any;
  private returned?: Record<string, any>;
  constructor(private readonly table: any) {
    super(() =>
      mutate(async () => {
        const store = await load();
        const name = tableName(this.table);
        const deleted = store[name].filter((row) =>
          matches(this.table, revive(this.table, row), this.condition),
        );
        removeRows(store, name, new Set(deleted));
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
