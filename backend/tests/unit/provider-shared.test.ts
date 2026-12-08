import { describe, expect, it } from "bun:test";
import { extractJsonText, sleepWithSignal } from "../../src/ai/providers/shared.ts";

describe("Provider helpers", () => {
  it("extracts JSON from reasoning, fences, and surrounding prose", () => {
    expect(extractJsonText('<think>{"no":1}</think>```json\n{"a":1}\n```')).toBe('{"a":1}');
    expect(extractJsonText('Sure! {"a":{"b":2}} hope that helps')).toBe('{"a":{"b":2}}');
    expect(extractJsonText("not json")).toBe("not json");
  });

  it("stops sleeping as soon as the signal aborts", async () => {
    const controller = new AbortController();
    const started = Date.now();
    const sleeping = sleepWithSignal(10_000, controller.signal);
    controller.abort();
    await expect(sleeping).rejects.toBeDefined();
    expect(Date.now() - started).toBeLessThan(1000);
  });
});
