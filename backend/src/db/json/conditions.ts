import { PgDialect } from "drizzle-orm/pg-core";
import { columnKey } from "./table.ts";
import type { Row } from "./types.ts";

const dialect = new PgDialect();

export function asQuery(condition: any): { sql: string; params: unknown[] } {
  return dialect.sqlToQuery(condition);
}

export function compare(left: unknown, right: unknown): number {
  const a = left instanceof Date ? left.getTime() : left;
  const b = right instanceof Date ? right.getTime() : right;
  return a === b ? 0 : a! < b! ? -1 : 1;
}

export function matches(table: any, row: Row, condition?: any): boolean {
  if (!condition) return true;
  const { sql, params } = asQuery(condition);
  const expressions = sql.replace(/^\(|\)$/g, "").split(/\s+(?:and|or)\s+/i);
  const joins = sql.match(/\s+(and|or)\s+/gi)?.map((item) => item.trim().toLowerCase()) || [];
  let paramIndex = 0;
  const results = expressions.map((expression) => {
    const column = expression.match(/"[^".]+"\."([^"]+)"/);
    const key = column ? columnKey(table, column[1]) : "";
    const value = row[key];
    if (/ is null$/i.test(expression)) return value == null;
    const parameter = params[paramIndex++];
    if (/ ilike /i.test(expression)) {
      const needle = String(parameter).replaceAll("%", "").toLowerCase();
      return String(value ?? "")
        .toLowerCase()
        .includes(needle);
    }
    if (/ >= /.test(expression)) return compare(value, parameter) >= 0;
    if (/ <= /.test(expression)) return compare(value, parameter) <= 0;
    if (/ > /.test(expression)) return compare(value, parameter) > 0;
    if (/ < /.test(expression)) return compare(value, parameter) < 0;
    return compare(value, parameter) === 0;
  });
  return results.reduce(
    (current, result, index) => (joins[index - 1] === "or" ? current || result : current && result),
    true,
  );
}
