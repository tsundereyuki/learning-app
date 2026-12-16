import { type Column, getTableColumns, is } from "drizzle-orm";
import { PgTable, getTableConfig } from "drizzle-orm/pg-core";
import * as schema from "../schema.ts";
import type { Row } from "./types.ts";

// Table metadata for the JSON store, derived once from the Drizzle schema.

const schemaEntries = Object.entries(schema as Record<string, unknown>).filter(
  (entry): entry is [string, PgTable] => is(entry[1], PgTable),
);

/** Store keys of every table, i.e. the schema export names (`users`, `sourceChunks`, ...). */
export const tableNames = schemaEntries.map(([key]) => key);

const namesByTable = new Map<unknown, string>(schemaEntries.map(([key, table]) => [table, key]));

export function tableName(table: any): string {
  const name = namesByTable.get(table);
  if (!name) throw new Error("Unknown JSON database table");
  return name;
}

export function tableByName(name: string): PgTable {
  const table = (schema as Record<string, any>)[name];
  if (!is(table, PgTable)) throw new Error(`Unknown JSON database table: ${name}`);
  return table;
}

const columnCache = new WeakMap<object, Record<string, Column>>();

/** Columns keyed by their property name (`createdAt`), not their SQL name (`created_at`). */
export function columns(table: any): Record<string, Column> {
  let cached = columnCache.get(table);
  if (!cached) {
    cached = getTableColumns(table) as Record<string, Column>;
    columnCache.set(table, cached);
  }
  return cached;
}

const keyCache = new WeakMap<object, Map<string, string>>();

/** Maps an SQL column name to the row key it is stored under. */
export function columnKey(table: any, columnName: string): string {
  let keys = keyCache.get(table);
  if (!keys) {
    keys = new Map(Object.entries(columns(table)).map(([key, column]) => [column.name, key]));
    keyCache.set(table, keys);
  }
  return keys.get(columnName) ?? columnName;
}

function isSqlValue(value: unknown): boolean {
  return (value as any)?.constructor?.name === "SQL";
}

const dateKeyCache = new WeakMap<object, Set<string>>();

function dateKeys(table: any): Set<string> {
  let keys = dateKeyCache.get(table);
  if (!keys) {
    keys = new Set(
      Object.entries(columns(table))
        .filter(([, column]) => column.dataType === "date")
        .map(([key]) => key),
    );
    dateKeyCache.set(table, keys);
  }
  return keys;
}

/**
 * Converts a stored (JSON) row into the shape Drizzle returns: timestamps become `Date`s and
 * JSON values are deep copies, so callers can never mutate the store through a result.
 */
export function revive(table: any, row: Row): Row {
  const dates = dateKeys(table);
  const result: Row = {};
  for (const [key, value] of Object.entries(row)) {
    if (dates.has(key) && value != null) result[key] = new Date(value as string);
    else if (value !== null && typeof value === "object") result[key] = structuredClone(value);
    else result[key] = value;
  }
  return result;
}

/** Converts a value into its stored JSON form (dates become ISO strings); always a copy. */
export function serialise(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(serialise);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Row).map(([key, item]) => [key, serialise(item)]),
    );
  }
  return value;
}

/** Applies column defaults to an insert, like PostgreSQL. Missing nullable columns become null. */
export function applyDefaults(table: any, input: Row): Row {
  const result: Row = {};
  const known = columns(table);
  for (const [key, column] of Object.entries(known) as [string, any][]) {
    const value = input[key];
    if (value !== undefined) {
      result[key] = value;
      continue;
    }
    if (column.defaultFn) result[key] = column.defaultFn();
    else if (isSqlValue(column.default)) {
      // defaultNow() and defaultRandom() are the only SQL defaults in the schema.
      if (column.dataType === "date") result[key] = new Date();
      else if (column.columnType === "PgUUID") result[key] = crypto.randomUUID();
      else throw new Error(`JSON store cannot evaluate the SQL default of ${column.name}`);
    } else if (column.default !== undefined) result[key] = structuredClone(column.default);
    else result[key] = null;
  }
  return result;
}

/** Picks the selected fields (`{ id: table.id }`) from a row; returns the whole row otherwise. */
export function project(row: Row, fields?: Record<string, any>): Row {
  if (!fields) return row;
  return Object.fromEntries(
    Object.entries(fields).map(([key, column]: [string, any]) => [
      key,
      row[columnKey(column.table, column.name)],
    ]),
  );
}

export interface UniqueKey {
  name: string;
  keys: string[];
}

export interface ForeignKeyLink {
  name: string;
  child: string;
  childKeys: string[];
  parent: string;
  parentKeys: string[];
  onDelete: string | undefined;
}

const uniqueCache = new Map<string, UniqueKey[]>();

/** Primary keys, unique columns and unique indexes of a table. */
export function uniqueKeys(name: string): UniqueKey[] {
  const cached = uniqueCache.get(name);
  if (cached) return cached;
  const table = tableByName(name);
  const config = getTableConfig(table);
  const found: UniqueKey[] = [];
  for (const [key, column] of Object.entries(columns(table))) {
    if (column.primary) found.push({ name: `${config.name}_pkey`, keys: [key] });
    else if (column.isUnique)
      found.push({ name: `${config.name}_${column.name}_unique`, keys: [key] });
  }
  for (const primaryKey of config.primaryKeys) {
    found.push({
      name: primaryKey.getName(),
      keys: primaryKey.columns.map((column) => columnKey(table, column.name)),
    });
  }
  for (const unique of config.uniqueConstraints) {
    found.push({
      name: unique.getName() ?? `${config.name}_unique`,
      keys: unique.columns.map((column) => columnKey(table, column.name)),
    });
  }
  for (const index of config.indexes) {
    if (!index.config.unique) continue;
    found.push({
      name: index.config.name ?? `${config.name}_unique_index`,
      keys: index.config.columns.map((column: any) => columnKey(table, column.name)),
    });
  }
  uniqueCache.set(name, found);
  return found;
}

let foreignKeys: ForeignKeyLink[] | null = null;

function allForeignKeys(): ForeignKeyLink[] {
  if (!foreignKeys) {
    foreignKeys = [];
    for (const child of tableNames) {
      const childTable = tableByName(child);
      for (const foreignKey of getTableConfig(childTable).foreignKeys) {
        const reference = foreignKey.reference();
        foreignKeys.push({
          name: foreignKey.getName(),
          child,
          childKeys: reference.columns.map((column) => columnKey(childTable, column.name)),
          parent: tableName(reference.foreignTable),
          parentKeys: reference.foreignColumns.map((column) =>
            columnKey(reference.foreignTable, column.name),
          ),
          onDelete: foreignKey.onDelete,
        });
      }
    }
  }
  return foreignKeys;
}

/** Foreign keys declared on `child` (rows of `child` that point at a parent). */
export function foreignKeysFrom(child: string): ForeignKeyLink[] {
  return allForeignKeys().filter((link) => link.child === child);
}

/** Foreign keys that point at `parent`. */
export function foreignKeysTo(parent: string): ForeignKeyLink[] {
  return allForeignKeys().filter((link) => link.parent === parent);
}
