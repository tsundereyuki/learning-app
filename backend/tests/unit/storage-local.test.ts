import { afterAll, describe, expect, it } from "bun:test";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { AppError } from "../../src/lib/errors.ts";
import { LocalDiskStorage } from "../../src/storage/local.ts";

const root = mkdtempSync(join(tmpdir(), "study-storage-"));
const storage = new LocalDiskStorage(root);

afterAll(() => rmSync(root, { recursive: true, force: true }));

describe("LocalDiskStorage", () => {
  it("saves, reads, overwrites and deletes files without leaving temporary files", async () => {
    const key = "users/u1/sources/s1/a.txt";
    await storage.saveFile(key, new TextEncoder().encode("first"));
    await storage.saveFile(key, new TextEncoder().encode("second"));
    expect(new TextDecoder().decode(await storage.getFile(key))).toBe("second");
    expect(readdirSync(join(root, "users/u1/sources/s1"))).toEqual(["a.txt"]);

    await storage.deleteFile(key);
    expect(await storage.exists(key)).toBe(false);
    // Deleting a missing file is a no-op.
    await storage.deleteFile(key);
  });

  it("reports a missing file as NOT_FOUND", async () => {
    const error = await storage.getFile("missing.bin").catch((err) => err);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe("NOT_FOUND");
  });

  it("rejects keys that escape the storage root", () => {
    expect(() => storage.getFilePath("../outside.txt")).toThrow();
    expect(() => storage.getFilePath("users/../../outside.txt")).toThrow();
    expect(storage.getFilePath("/users/u1/a.txt")).toBe(join(root, "users/u1/a.txt"));
  });

  it("deletes a prefix but never the root", async () => {
    await storage.saveFile("users/u2/x/1.bin", new Uint8Array([1]));
    await storage.deletePrefix("users/u2");
    expect(await storage.exists("users/u2/x/1.bin")).toBe(false);
    await expect(storage.deletePrefix("")).rejects.toThrow();
  });
});
