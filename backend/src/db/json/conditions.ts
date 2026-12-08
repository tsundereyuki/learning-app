import { Column, type SQL, getTableName } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import { columnKey } from "./table.ts";
import type { Row } from "./types.ts";

// The JSON store evaluates the SQL text Drizzle renders for a condition. This supports the
// subset the services use: and/or/not with parentheses, = <> < <= > >=, is [not] null,
// [i]like, and `column->>'key'` JSON text lookups.

const dialect = new PgDialect();

export function asQuery(condition: SQL | Column): { sql: string; params: unknown[] } {
  // A bare column (e.g. `.orderBy(table.idx)`) renders as its qualified name.
  if (condition instanceof Column) {
    return { sql: `"${getTableName(condition.table)}"."${condition.name}"`, params: [] };
  }
  return dialect.sqlToQuery(condition);
}

function toComparable(value: unknown, reference: unknown): unknown {
  if (value instanceof Date) return value.getTime();
  // Timestamp parameters are rendered as ISO strings; compare them as instants.
  if (reference instanceof Date && typeof value === "string") return new Date(value).getTime();
  return value;
}

/** Orders two stored values; nullish values sort last, like PostgreSQL's default ascending order. */
export function compare(left: unknown, right: unknown): number {
  if (left == null || right == null) return left == null ? (right == null ? 0 : 1) : -1;
  const a = toComparable(left, right) as any;
  const b = toComparable(right, left) as any;
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

type Token =
  | { kind: "column"; name: string; jsonKey?: string }
  | { kind: "param"; index: number }
  | { kind: "literal"; value: unknown }
  | { kind: "op"; value: string }
  | { kind: "word"; value: string }
  | { kind: "paren"; value: "(" | ")" };

const TOKEN_PATTERN =
  /\s*(?:"[^"]+"\."([^"]+)"(?:->>'([^']+)')?|\$(\d+)|(<=|>=|<>|!=|=|<|>)|([()])|'((?:[^']|'')*)'|(-?\d+(?:\.\d+)?)\b|([a-z_]+))/iy;

function tokenize(sql: string): Token[] {
  const tokens: Token[] = [];
  TOKEN_PATTERN.lastIndex = 0;
  while (TOKEN_PATTERN.lastIndex < sql.length) {
    if (/^\s*$/.test(sql.slice(TOKEN_PATTERN.lastIndex))) break;
    const match = TOKEN_PATTERN.exec(sql);
    if (!match) throw new Error(`JSON store cannot evaluate condition: ${sql}`);
    const [, column, jsonKey, param, op, paren, text, num, word] = match;
    if (column !== undefined) tokens.push({ kind: "column", name: column, jsonKey });
    else if (param !== undefined) tokens.push({ kind: "param", index: Number(param) - 1 });
    else if (op !== undefined) tokens.push({ kind: "op", value: op === "!=" ? "<>" : op });
    else if (paren !== undefined) tokens.push({ kind: "paren", value: paren as "(" | ")" });
    else if (text !== undefined)
      tokens.push({ kind: "literal", value: text.replaceAll("''", "'") });
    else if (num !== undefined) tokens.push({ kind: "literal", value: Number(num) });
    else if (word !== undefined) {
      const lower = word.toLowerCase();
      if (lower === "true" || lower === "false") {
        tokens.push({ kind: "literal", value: lower === "true" });
      } else {
        tokens.push({ kind: "word", value: lower });
      }
    }
  }
  return tokens;
}

function likeToRegExp(pattern: string, caseInsensitive: boolean): RegExp {
  let source = "";
  for (const char of pattern) {
    if (char === "%") source += "[\\s\\S]*";
    else if (char === "_") source += "[\\s\\S]";
    else source += char.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${source}$`, caseInsensitive ? "i" : "");
}

class ConditionEvaluator {
  private position = 0;

  constructor(
    private readonly tokens: Token[],
    private readonly params: unknown[],
    private readonly table: any,
    private readonly row: Row,
  ) {}

  evaluate(): boolean {
    const result = this.parseOr();
    if (this.position !== this.tokens.length)
      throw new Error("Unexpected trailing condition tokens");
    return result;
  }

  private peek(): Token | undefined {
    return this.tokens[this.position];
  }

  private isWord(value: string): boolean {
    const token = this.peek();
    return token?.kind === "word" && token.value === value;
  }

  private expectWord(value: string): void {
    if (!this.isWord(value)) throw new Error(`Expected "${value}" in condition`);
    this.position++;
  }

  private parseOr(): boolean {
    let result = this.parseAnd();
    while (this.isWord("or")) {
      this.position++;
      const right = this.parseAnd();
      result = result || right;
    }
    return result;
  }

  private parseAnd(): boolean {
    let result = this.parseUnary();
    while (this.isWord("and")) {
      this.position++;
      const right = this.parseUnary();
      result = result && right;
    }
    return result;
  }

  private parseUnary(): boolean {
    if (this.isWord("not")) {
      this.position++;
      return !this.parseUnary();
    }
    const token = this.peek();
    if (token?.kind === "paren" && token.value === "(") {
      this.position++;
      const result = this.parseOr();
      const closing = this.tokens[this.position++];
      if (closing?.kind !== "paren" || closing.value !== ")")
        throw new Error("Unbalanced condition");
      return result;
    }
    return this.parseComparison();
  }

  private parseOperand(): unknown {
    const token = this.tokens[this.position++];
    if (!token) throw new Error("Missing condition operand");
    if (token.kind === "column") {
      const value = this.row[columnKey(this.table, token.name)];
      if (token.jsonKey === undefined) return value;
      const nested = value && typeof value === "object" ? (value as Row)[token.jsonKey] : undefined;
      if (nested == null) return null;
      return typeof nested === "object" ? JSON.stringify(nested) : String(nested);
    }
    if (token.kind === "param") return this.params[token.index];
    if (token.kind === "literal") return token.value;
    if (token.kind === "word" && token.value === "null") return null;
    throw new Error("Unsupported condition operand");
  }

  private parseComparison(): boolean {
    const left = this.parseOperand();

    if (this.isWord("is")) {
      this.position++;
      const negated = this.isWord("not");
      if (negated) this.position++;
      this.expectWord("null");
      return negated ? left != null : left == null;
    }

    if (this.isWord("ilike") || this.isWord("like")) {
      const caseInsensitive = this.isWord("ilike");
      this.position++;
      const pattern = this.parseOperand();
      if (left == null || pattern == null) return false;
      return likeToRegExp(String(pattern), caseInsensitive).test(String(left));
    }

    const token = this.tokens[this.position++];
    if (token?.kind !== "op") throw new Error("Expected comparison operator");
    const right = this.parseOperand();
    // SQL comparisons with NULL are never true.
    if (left == null || right == null) return false;
    const order = compare(left, right);
    switch (token.value) {
      case "=":
        return order === 0;
      case "<>":
        return order !== 0;
      case "<":
        return order < 0;
      case "<=":
        return order <= 0;
      case ">":
        return order > 0;
      default:
        return order >= 0;
    }
  }
}

export function matches(table: any, row: Row, condition?: SQL): boolean {
  if (!condition) return true;
  const { sql, params } = asQuery(condition);
  return new ConditionEvaluator(tokenize(sql), params, table, row).evaluate();
}

/** Resolves an `orderBy` argument to the row key and direction it sorts by. */
export function ordering(table: any, order: SQL | Column): { key: string; descending: boolean } {
  const { sql } = asQuery(order);
  const column = sql.match(/"[^"]+"\."([^"]+)"/)?.[1];
  if (!column) throw new Error(`JSON store cannot order by: ${sql}`);
  return { key: columnKey(table, column), descending: /\sdesc$/i.test(sql) };
}
