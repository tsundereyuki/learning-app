import type { MaterialType, SourceKind, SourceStatus } from "./types";

/**
 * React Query keys. List keys only include their filter object when one is
 * given, so `queryKeys.sources()` (`["sources"]`) is a prefix of every
 * filtered source list and can be used to invalidate all of them.
 */
export const queryKeys = {
  home: ["home"] as const,
  sources: (params?: { status?: SourceStatus; kind?: SourceKind; q?: string }) =>
    params ? (["sources", params] as const) : (["sources"] as const),
  source: (id: string) => ["source", id] as const,
  sourceText: (id: string) => ["sourceText", id] as const,
  materials: (params?: { type?: MaterialType; sourceId?: string; saved?: boolean; q?: string }) =>
    params ? (["materials", params] as const) : (["materials"] as const),
  material: (id: string) => ["material", id] as const,
  job: (id: string) => ["job", id] as const,
};
