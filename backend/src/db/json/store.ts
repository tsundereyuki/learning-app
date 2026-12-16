import { AsyncLocalStorage } from "node:async_hooks";
import { mkdir, open, readFile, rename, unlink } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { env } from "../../config/env.ts";
import { tableNames } from "./table.ts";
import type { DatabaseData } from "./types.ts";

// The whole database lives in memory and is written to one JSON file after every committed
// change. Writes are serialised through a single lock: each statement, and each transaction as a
// whole, runs alone and is rolled back in memory if it (or the file write) fails. Reads never
// wait for the lock; while a transaction is open they can observe its uncommitted rows.

const jsonPath = resolve(env.JSON_DB_PATH);
let data: DatabaseData | null = null;
let loading: Promise<DatabaseData> | null = null;
let lock: Promise<unknown> = Promise.resolve();

interface TransactionContext {
  active: boolean;
}
const transactionContext = new AsyncLocalStorage<TransactionContext>();

async function readDatabase(): Promise<DatabaseData> {
  let raw: Partial<DatabaseData> = {};
  try {
    raw = JSON.parse(await readFile(jsonPath, "utf8")) as DatabaseData;
  } catch (err: any) {
    // A missing file is a fresh database; a corrupt one must not be silently replaced.
    if (err?.code !== "ENOENT") throw err;
  }
  return Object.fromEntries(
    tableNames.map((key) => [key, Array.isArray(raw[key]) ? raw[key] : []]),
  );
}

export async function load(): Promise<DatabaseData> {
  if (data) return data;
  loading ??= readDatabase().then(
    (loaded) => {
      data = loaded;
      return loaded;
    },
    (error) => {
      loading = null;
      throw error;
    },
  );
  return loading;
}

/** Writes the current state to disk atomically (temporary file, fsync, rename). */
export async function persist(): Promise<void> {
  const snapshot = JSON.stringify(await load(), null, 2);
  await mkdir(dirname(jsonPath), { recursive: true });
  const temporaryPath = `${jsonPath}.${process.pid}.tmp`;
  const handle = await open(temporaryPath, "w");
  try {
    await handle.writeFile(snapshot, "utf8");
    await handle.sync();
  } finally {
    await handle.close();
  }
  await rename(temporaryPath, jsonPath);
}

function withLock<T>(action: () => Promise<T>): Promise<T> {
  const pending = lock.then(action);
  lock = pending.then(
    () => {},
    () => {},
  );
  return pending;
}

function inTransaction(): boolean {
  return transactionContext.getStore()?.active === true;
}

/** Runs `action`, restoring the in-memory state if it fails. Persists unless nested. */
async function atomically<T>(action: () => T | Promise<T>, nested: boolean): Promise<T> {
  const before = structuredClone(await load());
  try {
    const result = await action();
    if (!nested) await persist();
    return result;
  } catch (error) {
    data = before;
    throw error;
  }
}

/**
 * Runs one write statement. Inside a transaction it joins it (and is persisted at commit);
 * otherwise it waits for the lock and is persisted on its own.
 */
export function mutate<T>(action: () => T | Promise<T>): Promise<T> {
  if (inTransaction()) return atomically(action, true);
  return withLock(() => atomically(action, false));
}

/**
 * Runs `callback` as one atomic unit: other writers wait until it finishes, and every change it
 * made is discarded if it throws. A nested call behaves like a savepoint.
 */
export function transaction<T>(callback: () => Promise<T>): Promise<T> {
  if (inTransaction()) return atomically(callback, true);
  return withLock(async () => {
    const context: TransactionContext = { active: true };
    try {
      return await transactionContext.run(context, () => atomically(callback, false));
    } finally {
      // Work the callback left running in the background must not keep joining a closed
      // transaction.
      context.active = false;
    }
  });
}

export async function checkDbHealth(): Promise<boolean> {
  const probe = `${jsonPath}.health-${crypto.randomUUID()}`;
  try {
    await load();
    await mkdir(dirname(jsonPath), { recursive: true });
    const handle = await open(probe, "wx");
    await handle.close();
    return true;
  } catch {
    return false;
  } finally {
    await unlink(probe).catch(() => {});
  }
}
