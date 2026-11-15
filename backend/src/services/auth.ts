import type { schema } from "../db/client.ts";

export function formatUserResponse(user: typeof schema.users.$inferSelect) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    isGuest: user.isGuest,
    preferences: user.preferences,
    consent: {
      aiProcessing: !!user.consentVersion,
      version: user.consentVersion,
      acceptedAt: user.consentAt ? user.consentAt.toISOString() : null,
    },
    createdAt: user.createdAt.toISOString(),
  };
}
