import { and, desc, eq, gte, or } from "drizzle-orm";
import { Elysia } from "elysia";
import { getDb, schema } from "../db/client.ts";
import { authPlugin } from "../plugins/auth.ts";
import {
  serializeJob,
  serializeMaterial,
  serializeSource,
  toMaterialSummary,
} from "../services/serializers.ts";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export const homeRoutes = new Elysia({ prefix: "/v1" }).use(authPlugin).get(
  "/home",
  async ({ user }) => {
    const db = getDb();
    const userId = user.id;

    const [sources, materials, recentSessions, activeJobs] = await Promise.all([
      db
        .select()
        .from(schema.sources)
        .where(eq(schema.sources.userId, userId))
        .orderBy(desc(schema.sources.createdAt)),
      db
        .select()
        .from(schema.materials)
        .where(eq(schema.materials.userId, userId))
        .orderBy(desc(schema.materials.createdAt)),
      db
        .select({ id: schema.studySessions.id })
        .from(schema.studySessions)
        .where(
          and(
            eq(schema.studySessions.userId, userId),
            gte(schema.studySessions.startedAt, new Date(Date.now() - SEVEN_DAYS_MS)),
          ),
        ),
      db
        .select()
        .from(schema.jobs)
        .where(
          and(
            eq(schema.jobs.userId, userId),
            or(eq(schema.jobs.status, "queued"), eq(schema.jobs.status, "running")),
          ),
        )
        .orderBy(desc(schema.jobs.createdAt)),
    ]);

    return {
      stats: {
        sources: sources.length,
        materials: materials.length,
        sessionsLast7Days: recentSessions.length,
      },
      activeJobs: activeJobs.map(serializeJob),
      recentSources: sources.slice(0, 5).map(serializeSource),
      recentMaterials: materials.slice(0, 5).map((m) => serializeMaterial(toMaterialSummary(m))),
    };
  },
  { detail: { tags: ["Home"], summary: "Get home dashboard stats and recent items" } },
);
