import { and, eq, sql } from "drizzle-orm";
import { env } from "../config/env.ts";
import { getDb, schema } from "../db/client.ts";
import { AppError } from "../lib/errors.ts";
import { getBangkokDateString, getBangkokMidnightIso } from "../lib/time.ts";

type QuotaKind = "generations" | "chatMessages";

const LIMITS: Record<QuotaKind, { limit: () => number; message: string }> = {
  generations: {
    limit: () => env.MAX_GENERATIONS_PER_DAY,
    message: "Daily generation quota exceeded",
  },
  chatMessages: {
    limit: () => env.MAX_CHAT_MESSAGES_PER_DAY,
    message: "Daily chat quota exceeded",
  },
};

/**
 * Checks the user's daily (Asia/Bangkok) counter and increments it. The read and the increment
 * run in one transaction, so concurrent requests cannot both take the last unit of quota.
 */
async function checkAndIncrement(userId: string, kind: QuotaKind): Promise<void> {
  const { limit, message } = LIMITS[kind];
  const today = getBangkokDateString();

  await getDb().transaction(async (tx) => {
    const [counter] = await tx
      .select()
      .from(schema.usageCounters)
      .where(and(eq(schema.usageCounters.userId, userId), eq(schema.usageCounters.day, today)));

    if ((counter?.[kind] ?? 0) >= limit()) {
      throw new AppError("QUOTA_EXCEEDED", {
        message,
        details: { limit: limit(), resetsAt: getBangkokMidnightIso() },
      });
    }

    await tx
      .insert(schema.usageCounters)
      .values({
        userId,
        day: today,
        generations: kind === "generations" ? 1 : 0,
        chatMessages: kind === "chatMessages" ? 1 : 0,
      })
      .onConflictDoUpdate({
        target: [schema.usageCounters.userId, schema.usageCounters.day],
        set: { [kind]: sql`${schema.usageCounters[kind]} + 1` },
      });
  });
}

export function checkAndIncrementGenerationQuota(userId: string): Promise<void> {
  return checkAndIncrement(userId, "generations");
}

export function checkAndIncrementChatQuota(userId: string): Promise<void> {
  return checkAndIncrement(userId, "chatMessages");
}
