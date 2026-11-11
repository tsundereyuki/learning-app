import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { env } from "../../config/env.ts";
import { serialise, tableNames } from "./table.ts";
import type { DatabaseData } from "./types.ts";

const jsonPath = resolve(env.JSON_DB_PATH);
let data: DatabaseData | null = null;
let writeQueue = Promise.resolve();
let mutationQueue = Promise.resolve();

export async function load(): Promise<DatabaseData> {
  if (data) return data;
  try {
    const raw = JSON.parse(await readFile(jsonPath, "utf8")) as DatabaseData;
    data = Object.fromEntries(tableNames.map((key) => [key, raw[key] || []]));
  } catch (err: any) {
    if (err?.code !== "ENOENT") throw err;
    data = Object.fromEntries(tableNames.map((key) => [key, []]));
  }
  return data;
}

export async function persist(): Promise<void> {
  const snapshot = JSON.stringify(serialise(await load()), null, 2);
  const pending = writeQueue.then(async () => {
    await mkdir(dirname(jsonPath), { recursive: true });
    const temporaryPath = `${jsonPath}.tmp`;
    await writeFile(temporaryPath, snapshot, "utf8");
    await rename(temporaryPath, jsonPath);
  });
  writeQueue = pending.catch(() => {});
  await pending;
}

export function mutate<T>(action: () => Promise<T>): Promise<T> {
  const pending = mutationQueue.then(async () => {
    const before = structuredClone(await load());
    try {
      return await action();
    } catch (error) {
      data = before;
      throw error;
    }
  });
  mutationQueue = pending.then(
    () => {},
    () => {},
  );
  return pending;
}

export async function checkDbHealth(): Promise<boolean> {
  const probe = `${jsonPath}.health-${crypto.randomUUID()}`;
  try {
    await load();
    await mkdir(dirname(jsonPath), { recursive: true });
    await writeFile(probe, "ok", { flag: "wx" });
    await unlink(probe);
    return true;
  } catch {
    return false;
  } finally {
    await unlink(probe).catch(() => {});
  }
}
