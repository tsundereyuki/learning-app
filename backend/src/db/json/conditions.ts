import { Column, type SQL, getTableName } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import { columnKey } from "./table.ts";
import type { Row } from "./types.ts";

// The JSON store evaluates the SQL text Drizzle renders for a condition. This supports the
// subset the application uses: and/or/not with parentheses, = <> < <= > >=, is [not] null,
// [not] [i]like, [not] in (...), between, boolean literals, and `column->>'key'` JSON text
// lookups. Anything else throws, so an unsupported query fails loudly instead of matching
// the wrong rows.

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
  // numeric columns are stored as strings; compare them with numbers numerically.
  if (typeof reference === "number" && typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (!Number.isNaN(parsed)) return parsed;
  }
  if (value !== null && typeof value === "object") return JSON.stringify(value);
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
  | { kind: "comma" }
  | { kind: "paren"; value: "(" | ")" };

const TOKEN_PATTERN =
  /\s*(?:"[^"]+"\."([^"]+)"(?:->>'([^']+)')?|\$(\d+)|(<=|>=|<>|!=|=|<|>)|([()])|(,)|'((?:[^']|'')*)'|(-?\d+(?:\.\d+)?)\b|([a-z_]+))/iy;

function tokenize(sql: string): Token[] {
  const tokens: Token[] = [];
  TOKEN_PATTERN.lastIndex = 0;
  while (TOKEN_PATTERN.lastIndex < sql.length) {
    if (/^\s*$/.test(sql.slice(TOKEN_PATTERN.lastIndex))) break;
    const match = TOKEN_PATTERN.exec(sql);
    if (!match) throw new Error(`JSON store cannot evaluate condition: ${sql}`);
    const [, column, jsonKey, param, op, paren, comma, text, num, word] = match;
    if (column !== undefined) tokens.push({ kind: "column", name: column, jsonKey });
    else if (param !== undefined) tokens.push({ kind: "param", index: Number(param) - 1 });
    else if (op !== undefined) tokens.push({ kind: "op", value: op === "!=" ? "<>" : op });
    else if (paren !== undefined) tokens.push({ kind: "paren", value: paren as "(" | ")" });
    else if (comma !== undefined) tokens.push({ kind: "comma" });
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

/** Converts a LIKE pattern to a RegExp. `\` escapes the next character, as in PostgreSQL. */
export function likeToRegExp(pattern: string, caseInsensitive: boolean): RegExp {
  let source = "";
  let escaped = false;
  for (const char of pattern) {
    if (!escaped && char === "\\") {
      escaped = true;
      continue;
    }
    if (!escaped && char === "%") source += "[\\s\\S]*";
    else if (!escaped && char === "_") source += "[\\s\\S]";
    else source += char.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    escaped = false;
  }
  return new RegExp(`^${source}$`, caseInsensitive ? "iu" : "u");
}

/** Escapes LIKE wildcards in user input so it is matched literally inside `%...%`. */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

class ConditionEvaluator {
  private position = 0;
  private row: Row = {};

  constructor(
    private readonly tokens: Token[],
    private readonly params: unknown[],
    private readonly table: any,
  ) {}

  evaluate(row: Row): boolean {
    this.row = row;
    this.position = 0;
    const result = this.parseOr();
    if (this.position !== this.tokens.length)
      throw new Error("Unexpected trailing condition tokens");
    return result;
  }

  private peek(offset = 0): Token | undefined {
    return this.tokens[this.position + offset];
  }

  private isWord(value: string, offset = 0): boolean {
    const token = this.peek(offset);
    return token?.kind === "word" && token.value === value;
  }

  private expectWord(value: string): void {
    if (!this.isWord(value)) throw new Error(`Expected "${value}" in condition`);
    this.position++;
  }

  private expectParen(value: "(" | ")"): void {
    const token = this.tokens[this.position++];
    if (token?.kind !== "paren" || token.value !== value) throw new Error("Unbalanced condition");
  }

  // Every branch is evaluated (no short-circuit) so the parser always consumes all tokens.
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
    // A parenthesised group, unless it is an operand such as `(...) = x` (not used by Drizzle).
    if (token?.kind === "paren" && token.value === "(") {
      this.position++;
      const result = this.parseOr();
      this.expectParen(")");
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

  private parseList(): unknown[] {
    this.expectParen("(");
    const values: unknown[] = [];
    while (true) {
      values.push(this.parseOperand());
      const token = this.peek();
      if (token?.kind === "comma") {
        this.position++;
        continue;
      }
      break;
    }
    this.expectParen(")");
    return values;
  }

  private atExpressionEnd(): boolean {
    const token = this.peek();
    return (
      !token ||
      (token.kind === "paren" && token.value === ")") ||
      this.isWord("and") ||
      this.isWord("or")
    );
  }

  private parseComparison(): boolean {
    const left = this.parseOperand();

    // A bare boolean expression, e.g. `false` (empty inArray) or a boolean column.
    if (this.atExpressionEnd()) return left === true;

    if (this.isWord("is")) {
      this.position++;
      const negated = this.isWord("not");
      if (negated) this.position++;
      this.expectWord("null");
      return negated ? left != null : left == null;
    }

    const negated = this.isWord("not");
    if (negated) this.position++;

    if (this.isWord("ilike") || this.isWord("like")) {
      const caseInsensitive = this.isWord("ilike");
      this.position++;
      const pattern = this.parseOperand();
      // SQL: comparisons with NULL are never true, negated or not.
      if (left == null || pattern == null) return false;
      const matched = likeToRegExp(String(pattern), caseInsensitive).test(String(left));
      return negated ? !matched : matched;
    }

    if (this.isWord("in")) {
      this.position++;
      const values = this.parseList();
      if (left == null) return false;
      const found = values.some((value) => value != null && compare(left, value) === 0);
      return negated ? !found && !values.some((value) => value == null) : found;
    }

    if (this.isWord("between")) {
      this.position++;
      const low = this.parseOperand();
      this.expectWord("and");
      const high = this.parseOperand();
      if (left == null || low == null || high == null) return false;
      const inside = compare(left, low) >= 0 && compare(left, high) <= 0;
      return negated ? !inside : inside;
    }

    if (negated) throw new Error("Unsupported use of NOT in condition");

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

/** Compiles a condition once into a row predicate. */
export function compileCondition(table: any, condition?: SQL | Column): (row: Row) => boolean {
  if (!condition) return () => true;
  const { sql, params } = asQuery(condition);
  const evaluator = new ConditionEvaluator(tokenize(sql), params, table);
  return (row) => evaluator.evaluate(row);
}

export function matches(table: any, row: Row, condition?: SQL): boolean {
  return compileCondition(table, condition)(row);
}

/** Resolves an `orderBy` argument to the row key and direction it sorts by. */
export function ordering(table: any, order: SQL | Column): { key: string; descending: boolean } {
  const { sql } = asQuery(order);
  const column = sql.match(/"[^"]+"\."([^"]+)"/)?.[1];
  if (!column) throw new Error(`JSON store cannot order by: ${sql}`);
  return { key: columnKey(table, column), descending: /\sdesc$/i.test(sql) };
}
