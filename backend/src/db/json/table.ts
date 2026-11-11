import * as schema from "../schema.ts";
import type { Row } from "./types.ts";

export const tableNames = Object.keys(schema).filter((key) => {
  const value = (schema as Record<string, any>)[key];
  return value && typeof value === "object" && Object.values(value).some((item: any) => item?.name);
});

export function tableName(table: any): string {
  for (const key of tableNames) {
    if ((schema as Record<string, any>)[key] === table) return key;
  }
  throw new Error("Unknown JSON database table");
}

export function columns(table: any): Record<string, any> {
  return Object.fromEntries(Object.entries(table).filter(([, value]: any) => value?.name));
}

export function columnKey(table: any, columnName: string): string {
  return (
    Object.entries(columns(table)).find(([, value]: any) => value.name === columnName)?.[0] ??
    columnName
  );
}

export function revive(table: any, row: Row): Row {
  const dateKeys = new Set(
    Object.entries(columns(table))
      .filter(([, value]: any) => value.dataType === "date")
      .map(([key]) => key),
  );
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [
      key,
      dateKeys.has(key) && value ? new Date(value as string) : value,
    ]),
  );
}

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

export function applyDefaults(table: any, input: Row): Row {
  const result = { ...input };
  for (const [key, column] of Object.entries(columns(table)) as [string, any][]) {
    if (result[key] !== undefined) continue;
    if (key === "id") result[key] = crypto.randomUUID();
    else if (
      ["createdAt", "updatedAt", "startedAt", "answeredAt", "runAfter", "dueAt"].includes(key)
    )
      result[key] = new Date();
    else if (column.default !== undefined && typeof column.default !== "object")
      result[key] = column.default;
    else if (column.default && column.dataType === "json")
      result[key] = structuredClone(column.default);
    else if (column.notNull) result[key] = null;
  }
  return result;
}

export function project(row: Row, fields?: Record<string, any>): Row {
  if (!fields) return row;
  return Object.fromEntries(
    Object.entries(fields).map(([key, column]: [string, any]) => [
      key,
      row[columnKey(column.table, column.name)],
    ]),
  );
}
