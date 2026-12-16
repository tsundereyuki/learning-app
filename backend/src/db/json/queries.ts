import type { SQL } from "drizzle-orm";
import { asQuery, compare, compileCondition, ordering } from "./conditions.ts";
import { load, mutate } from "./store.ts";
import {
  applyDefaults,
  columnKey,
  columns,
  foreignKeysFrom,
  foreignKeysTo,
  project,
  revive,
  serialise,
  tableName,
  uniqueKeys,
} from "./table.ts";
import { type DatabaseData, DatabaseError, type JsonQuery, type Row, SQLSTATE } from "./types.ts";

// Drizzle-compatible query builders over the in-memory JSON store. Stored rows are plain JSON
// (timestamps as ISO strings); results are revived copies. Writes enforce NOT NULL, primary
// key / unique and foreign key constraints from the schema and mirror ON DELETE actions.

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
  offset(_count: number) {
    return this;
  }
  // Row locks are meaningless here: writes are serialised by the store.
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
  onConflictDoUpdate(_value: { target: any | any[]; set: Row; where?: any }) {
    return this;
  }
  onConflictDoNothing(_value?: { target?: any | any[] }) {
    return this;
  }
}

function isSql(value: unknown): boolean {
  return (value as any)?.constructor?.name === "SQL";
}

/**
 * Resolves an SQL value in `.set()`: `column + n` / `column - n` arithmetic, or a bare column
 * reference (e.g. sql`detail`), which keeps the current value.
 */
function resolveSqlValue(table: any, row: Row, key: string, value: SQL): unknown {
  const text = asQuery(value).sql.trim();
  const arithmetic = text.match(/^(?:"[^"]+"\.)?"?([a-z_]+)"?\s*([+-])\s*(\d+(?:\.\d+)?)$/i);
  if (arithmetic) {
    const source = columnKey(table, arithmetic[1]);
    const delta = Number(arithmetic[3]) * (arithmetic[2] === "-" ? -1 : 1);
    return Number(row[source] ?? 0) + delta;
  }
  const reference = text.match(/^(?:"[^"]+"\.)?"?([a-z_]+)"?$/i);
  if (reference) return row[columnKey(table, reference[1])];
  throw new Error(`JSON store cannot evaluate update expression: ${text}`);
}

function applyUpdates(table: any, row: Row, updates: Row): Row {
  const known = columns(table);
  const next = { ...row };
  for (const [key, value] of Object.entries(updates)) {
    // Like Drizzle, undefined values are skipped and unknown keys ignored.
    if (value === undefined || !(key in known)) continue;
    next[key] = isSql(value) ? resolveSqlValue(table, row, key, value as SQL) : value;
  }
  return next;
}

function asArray<T>(value: T | T[]): T[] {
  return Array.isArray(value) ? value : [value];
}

type Changed = (key: string) => boolean;

function checkNotNull(table: any, name: string, row: Row, changed: Changed): void {
  for (const [key, column] of Object.entries(columns(table))) {
    if (column.notNull && row[key] == null && changed(key)) {
      throw new DatabaseError(
        SQLSTATE.notNullViolation,
        `null value in column "${column.name}" of relation "${name}" violates not-null constraint`,
        undefined,
        name,
      );
    }
  }
}

/** Throws if `stored` (serialised) would duplicate a unique key of another row. */
function checkUnique(
  store: DatabaseData,
  name: string,
  stored: Row,
  changed: Changed,
  self?: Row,
): void {
  for (const unique of uniqueKeys(name)) {
    if (!unique.keys.some(changed)) continue;
    // NULLs are distinct in PostgreSQL unique indexes.
    if (unique.keys.some((key) => stored[key] == null)) continue;
    const clash = store[name].some(
      (row) => row !== self && unique.keys.every((key) => row[key] === stored[key]),
    );
    if (clash) {
      throw new DatabaseError(
        SQLSTATE.uniqueViolation,
        `duplicate key value violates unique constraint "${unique.name}"`,
        unique.name,
        name,
      );
    }
  }
}

/** Throws if `stored` (serialised) points at a parent row that does not exist. */
function checkForeignKeys(store: DatabaseData, name: string, stored: Row, changed: Changed): void {
  for (const link of foreignKeysFrom(name)) {
    if (!link.childKeys.some(changed)) continue;
    if (link.childKeys.some((key) => stored[key] == null)) continue;
    const exists = store[link.parent].some((parent) =>
      link.childKeys.every((key, index) => parent[link.parentKeys[index]] === stored[key]),
    );
    if (!exists) {
      throw new DatabaseError(
        SQLSTATE.foreignKeyViolation,
        `insert or update on table "${name}" violates foreign key constraint "${link.name}"`,
        link.name,
        name,
      );
    }
  }
}

/**
 * Checks constraints for a new row, or for an update of the stored row `self`, and returns the
 * serialised row. Updates only check the columns they change, so legacy rows written before a
 * constraint was enforced stay editable.
 */
function validate(store: DatabaseData, table: any, name: string, row: Row, self?: Row): Row {
  const stored = serialise(row) as Row;
  const changed: Changed = (key) =>
    !self || JSON.stringify(stored[key] ?? null) !== JSON.stringify(self[key] ?? null);
  checkNotNull(table, name, row, changed);
  checkUnique(store, name, stored, changed, self);
  checkForeignKeys(store, name, stored, changed);
  return stored;
}

function targetKeys(table: any, target: any | any[]): string[] {
  return asArray(target).map((column: any) => columnKey(table, column.name));
}

export class SelectQuery extends Query<Row[]> implements JsonQuery {
  private condition: any;
  private orderings: any[] = [];
  private max?: number;
  private skip = 0;
  constructor(
    private readonly selected: Record<string, any> | undefined,
    private readonly table: any,
  ) {
    super(async () => {
      const store = await load();
      const test = compileCondition(this.table, this.condition);
      const rows = store[tableName(this.table)]
        .map((row) => revive(this.table, row))
        .filter((row) => test(row));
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
      const end = this.max === undefined ? undefined : this.skip + this.max;
      return rows.slice(this.skip, end).map((row) => project(row, this.selected));
    });
  }
  where(condition: any) {
    this.condition = condition;
    return this;
  }
  orderBy(...orderings: any[]) {
    this.orderings = orderings.filter(Boolean);
    return this;
  }
  limit(max: number) {
    this.max = Math.max(0, max);
    return this;
  }
  offset(count: number) {
    this.skip = Math.max(0, count);
    return this;
  }
}

export class InsertQuery extends Query<Row[]> implements JsonQuery {
  private inputs: Row[] = [];
  private returned?: Record<string, any>;
  private conflict?: { keys: string[]; set?: Row; condition?: any };
  constructor(private readonly table: any) {
    super(() =>
      mutate(async () => {
        const store = await load();
        const name = tableName(this.table);
        const results: Row[] = [];
        for (const input of this.inputs) {
          const item = applyDefaults(this.table, input);
          const existing = this.conflictingRow(store[name], item);
          if (existing && this.conflict) {
            const { set, condition } = this.conflict;
            // ON CONFLICT DO NOTHING, or DO UPDATE ... WHERE that does not match: no row.
            if (!set) continue;
            const current = revive(this.table, existing);
            if (!compileCondition(this.table, condition)(current)) continue;
            const updated = applyUpdates(this.table, current, set);
            Object.assign(existing, validate(store, this.table, name, updated, existing));
            results.push(revive(this.table, existing));
            continue;
          }
          const stored = validate(store, this.table, name, item);
          store[name].push(stored);
          results.push(revive(this.table, stored));
        }
        return results.map((row) => project(row, this.returned));
      }),
    );
  }
  private conflictingRow(rows: Row[], item: Row): Row | undefined {
    if (!this.conflict) return undefined;
    const stored = serialise(item) as Row;
    const candidates = this.conflict.keys.length
      ? [this.conflict.keys]
      : uniqueKeys(tableName(this.table)).map((unique) => unique.keys);
    for (const keys of candidates) {
      if (keys.some((key) => stored[key] == null)) continue;
      const found = rows.find((row) => keys.every((key) => row[key] === stored[key]));
      if (found) return found;
    }
    return undefined;
  }
  values(input: Row | Row[]) {
    this.inputs = asArray(input);
    return this;
  }
  returning(fields?: Record<string, any>) {
    this.returned = fields;
    return this;
  }
  onConflictDoUpdate(value: { target: any | any[]; set: Row; where?: any }) {
    this.conflict = {
      keys: targetKeys(this.table, value.target),
      set: value.set,
      condition: value.where,
    };
    return this;
  }
  onConflictDoNothing(value?: { target?: any | any[] }) {
    this.conflict = { keys: value?.target ? targetKeys(this.table, value.target) : [] };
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
        const store = await load();
        const name = tableName(this.table);
        const test = compileCondition(this.table, this.condition);
        const updated: Row[] = [];
        for (const stored of store[name]) {
          const row = revive(this.table, stored);
          if (!test(row)) continue;
          const next = applyUpdates(this.table, row, this.updates);
          Object.assign(stored, validate(store, this.table, name, next, stored));
          updated.push(revive(this.table, stored));
        }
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

function referenceKey(row: Row, keys: string[]): string | null {
  const values = keys.map((key) => row[key]);
  return values.some((value) => value == null) ? null : JSON.stringify(values);
}

/** Removes rows and applies the ON DELETE action of every foreign key that points at them. */
function removeRows(store: DatabaseData, table: string, doomed: Set<Row>): void {
  if (doomed.size === 0) return;
  store[table] = store[table].filter((row) => !doomed.has(row));
  for (const link of foreignKeysTo(table)) {
    const parents = new Set(
      [...doomed].map((parent) => referenceKey(parent, link.parentKeys)).filter(Boolean),
    );
    const children = store[link.child].filter((row) => {
      const key = referenceKey(row, link.childKeys);
      return key !== null && parents.has(key);
    });
    if (children.length === 0) continue;
    if (link.onDelete === "cascade") {
      removeRows(store, link.child, new Set(children));
    } else if (link.onDelete === "set null") {
      for (const row of children) for (const key of link.childKeys) row[key] = null;
    } else {
      throw new DatabaseError(
        SQLSTATE.foreignKeyViolation,
        `update or delete on table "${table}" violates foreign key constraint "${link.name}" on table "${link.child}"`,
        link.name,
        table,
      );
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
        const test = compileCondition(this.table, this.condition);
        const deleted = store[name].filter((row) => test(revive(this.table, row)));
        removeRows(store, name, new Set(deleted));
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
